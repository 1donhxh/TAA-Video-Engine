
import sys
import json
import unittest
import tempfile

from pathlib import Path
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]

sys.path.insert(0, str(ROOT / "scripts"))

import produce_video as production


class TestProductionPipeline(unittest.TestCase):

    def setUp(self):

        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)

        self.root = Path(self.temp.name)

        self.project_path = (
            self.root / "test-production"
        )

        self.project_path.mkdir()

        self.config_path = (
            self.project_path / "config.json"
        )

        self.output_path = (
            self.project_path / "exports" / "video.mp4"
        )

        self.config = {
            "id": "test-production",
            "title": "Production Test",
            "version": "1.0.0",
            "settings": {
                "width": 720,
                "height": 1280,
                "fps": 30,
                "audio": {
                    "narration": {
                        "enabled": True,
                    },
                },
            },
            "scenes": [
                {
                    "id": "scene-1",
                    "narration": "Test narration.",
                },
            ],
        }

        self.config_path.write_text(
            json.dumps(self.config),
            encoding="utf-8",
        )

        self.validation = self.mock_function(
            "validate_file",
            [],
        )

        self.loader = self.mock_function(
            "load_config",
            self.config,
        )

        self.project = self.mock_function(
            "ensure_project",
            self.project_path,
        )

        self.status = self.mock_function(
            "update_status",
        )

        self.manifest = self.mock_function(
            "validate_manifest_file",
            [],
        )

        self.narration = self.mock_function(
            "generate_narration",
        )

        self.renderer = self.mock_function(
            "render_project",
            self.output_path,
        )

        self.quality = self.mock_function(
            "check_project",
            {
                "evaluation": {
                    "passed": True,
                },
            },
        )

        self.report = self.mock_function(
            "write_json",
        )

    def mock_function(
        self,
        name,
        return_value=None,
    ):

        patcher = patch.object(
            production,
            name,
            return_value=return_value,
        )

        mocked = patcher.start()

        self.addCleanup(patcher.stop)

        return mocked

    def run_production(self, **kwargs):

        return production.produce_video(
            self.config_path,
            **kwargs,
        )

    def get_report(self):

        args = self.report.call_args.args

        return args[1]

    # Narration requirements

    def test_narration_required(self):

        self.assertTrue(
            production.requires_narration(
                self.config
            )
        )

    def test_narration_disabled(self):

        self.config["settings"]["audio"][
            "narration"
        ]["enabled"] = False

        self.assertFalse(
            production.requires_narration(
                self.config
            )
        )

    def test_empty_narration(self):

        self.config["scenes"][0]["narration"] = ""

        self.assertFalse(
            production.requires_narration(
                self.config
            )
        )

    def test_whitespace_narration(self):

        self.config["scenes"][0]["narration"] = "   "

        self.assertFalse(
            production.requires_narration(
                self.config
            )
        )

    def test_missing_narration(self):

        self.config["scenes"][0].pop("narration")

        self.assertFalse(
            production.requires_narration(
                self.config
            )
        )

    # Successful production

    def test_successful_production(self):

        result = self.run_production()

        self.assertEqual(
            result,
            self.output_path,
        )

    def test_default_production_profile(self):

        self.run_production()

        self.renderer.assert_called_once_with(
            project_id="test-production",
            profile="production",
        )

    def test_draft_profile(self):

        self.run_production(profile="draft")

        self.renderer.assert_called_once_with(
            project_id="test-production",
            profile="draft",
        )

    def test_premium_profile(self):

        self.run_production(profile="premium")

        self.renderer.assert_called_once_with(
            project_id="test-production",
            profile="premium",
        )

    def test_existing_narration_reused(self):

        self.run_production()

        self.narration.assert_not_called()

        report = self.get_report()

        narration_stage = next(
            stage
            for stage in report["stages"]
            if stage["name"] == "narration"
        )

        self.assertEqual(
            narration_stage["status"],
            "reused",
        )

    def test_missing_narration_generated(self):

        self.manifest.side_effect = [
            ["Missing narration manifest."],
            [],
        ]

        self.run_production()

        self.narration.assert_called_once_with(
            self.config_path
        )

    def test_skip_valid_narration(self):

        self.run_production(
            skip_narration=True
        )

        self.narration.assert_not_called()

    def test_narration_not_required(self):

        self.config["settings"]["audio"][
            "narration"
        ]["enabled"] = False

        self.run_production()

        self.narration.assert_not_called()
        self.manifest.assert_not_called()

    def test_full_integrity_required(self):

        self.run_production()

        self.quality.assert_called_once_with(
            "test-production",
            full_integrity=True,
        )

    def test_completed_status(self):

        self.run_production()

        self.status.assert_called_with(
            "test-production",
            "completed",
            "Production and quality checks completed.",
        )

    def test_successful_report(self):

        self.run_production()

        report = self.get_report()

        self.assertEqual(
            report["status"],
            "completed",
        )

        self.assertEqual(
            report["projectId"],
            "test-production",
        )

        self.assertEqual(
            report["output"],
            str(self.output_path),
        )

        self.assertEqual(
            len(report["stages"]),
            6,
        )

        self.assertIsNone(report["error"])

    # Failure handling

    def test_invalid_configuration(self):

        self.validation.return_value = [
            "Invalid configuration."
        ]

        with self.assertRaises(ValueError):
            self.run_production()

        self.project.assert_not_called()
        self.renderer.assert_not_called()

    def test_invalid_export_profile(self):

        with self.assertRaises(ValueError):
            self.run_production(
                profile="invalid"
            )

        self.renderer.assert_not_called()

    def test_conflicting_project(self):

        self.project.side_effect = ValueError(
            "Conflicting project configuration."
        )

        with self.assertRaises(ValueError):
            self.run_production()

        self.renderer.assert_not_called()

    def test_skip_invalid_narration(self):

        self.manifest.return_value = [
            "Invalid narration."
        ]

        with self.assertRaises(ValueError):

            self.run_production(
                skip_narration=True
            )

        self.narration.assert_not_called()
        self.renderer.assert_not_called()

    def test_narration_generation_failure(self):

        self.manifest.return_value = [
            "Missing narration."
        ]

        self.narration.side_effect = RuntimeError(
            "Narration generation failed."
        )

        with self.assertRaises(RuntimeError):
            self.run_production()

        self.renderer.assert_not_called()

    def test_generated_narration_invalid(self):

        self.manifest.return_value = [
            "Invalid narration."
        ]

        with self.assertRaises(ValueError):
            self.run_production()

        self.narration.assert_called_once()
        self.renderer.assert_not_called()

    def test_rendering_failure(self):

        self.renderer.side_effect = RuntimeError(
            "Rendering failed."
        )

        with self.assertRaises(RuntimeError):
            self.run_production()

        self.quality.assert_not_called()

    def test_quality_failure(self):

        self.quality.return_value = {
            "evaluation": {
                "passed": False,
            },
        }

        with self.assertRaises(RuntimeError):
            self.run_production()

        report = self.get_report()

        self.assertEqual(
            report["status"],
            "failed",
        )

    def test_failed_production_report(self):

        self.renderer.side_effect = RuntimeError(
            "Rendering failed."
        )

        with self.assertRaises(RuntimeError):
            self.run_production()

        report = self.get_report()

        self.assertEqual(
            report["status"],
            "failed",
        )

        self.assertEqual(
            report["error"],
            "Rendering failed.",
        )

        self.assertEqual(
            report["stages"][-1]["name"],
            "rendering",
        )

        self.assertEqual(
            report["stages"][-1]["status"],
            "failed",
        )

    def test_keyboard_interrupt(self):

        self.renderer.side_effect = KeyboardInterrupt

        with self.assertRaises(KeyboardInterrupt):
            self.run_production()

        self.status.assert_called_with(
            "test-production",
            "failed",
            "Production interrupted by user.",
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
