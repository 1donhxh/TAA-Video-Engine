
import copy
import json
import tempfile
import unittest

from pathlib import Path
from unittest.mock import patch, MagicMock

from scripts.pipeline import renderer
from scripts.pipeline import project_manager as pm
from scripts.pipeline.validator import load_config


ROOT = Path(__file__).resolve().parents[1]

CONFIG_PATH = (
    ROOT / "src" / "data" / "videos"
    / "dynamic-example.json"
)


class TestRenderer(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.original_config = load_config(CONFIG_PATH)

    def setUp(self):

        self.temp = tempfile.TemporaryDirectory()

        self.addCleanup(self.temp.cleanup)

        self.workspace = Path(self.temp.name)

        self.projects_root = (
            self.workspace / "projects"
        )

        self.patcher = patch.object(
            pm,
            "PROJECTS_ROOT",
            self.projects_root,
        )

        self.patcher.start()

        self.addCleanup(self.patcher.stop)

        self.config = copy.deepcopy(
            self.original_config
        )

        self.config["id"] = "renderer-test"

        self.config["settings"]["audio"][
            "narration"
        ]["enabled"] = False

        self.config_path = (
            self.workspace / "config.json"
        )

        self.config_path.write_text(
            json.dumps(
                self.config,
                indent=2,
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )

        self.project_path = pm.create_project(
            self.config_path
        )

    def mock_process(
        self,
        command,
        *args,
        exit_code=0,
        create_output=True,
        **kwargs,
    ):

        output_index = command.index(
            "DynamicVideo"
        ) + 1

        output_path = Path(
            command[output_index]
        )

        if create_output:
            output_path.write_bytes(
                b"simulated-video-output"
            )

        process = MagicMock()

        process.__enter__.return_value = process

        process.stdout = iter([
            "Rendering started\n",
            "Rendering frames\n",
            "Rendering finished\n",
        ])

        process.wait.return_value = exit_code

        return process

    # Rendering settings

    def test_invalid_concurrency(self):

        with self.assertRaises(ValueError):

            renderer.render_project(
                "renderer-test",
                concurrency=0,
            )

    def test_invalid_scale(self):

        with self.assertRaises(ValueError):

            renderer.render_project(
                "renderer-test",
                scale=3,
            )

    def test_missing_project(self):

        with self.assertRaises(FileNotFoundError):

            renderer.render_project(
                "missing-project"
            )

    # Environment checks

    def test_missing_node(self):

        with patch.object(
            renderer.shutil,
            "which",
            return_value=None,
        ):

            with self.assertRaises(RuntimeError):

                renderer.get_remotion_command()

    def test_missing_remotion_cli(self):

        with patch.object(
            renderer.shutil,
            "which",
            return_value="node",
        ), patch.object(
            renderer,
            "ROOT",
            self.workspace,
        ):

            with self.assertRaises(
                FileNotFoundError
            ):

                renderer.get_remotion_command()

    # Successful rendering

    def test_successful_render(self):

        with patch.object(
            renderer,
            "get_remotion_command",
            return_value=["node", "mock-cli.js"],
        ), patch.object(
            renderer.subprocess,
            "Popen",
            side_effect=self.mock_process,
        ):

            output = renderer.render_project(
                "renderer-test"
            )

        self.assertTrue(output.is_file())

        metadata = pm.load_project(
            "renderer-test"
        )

        self.assertEqual(
            metadata["status"],
            "rendered",
        )

        self.assertEqual(
            metadata["renderCount"],
            1,
        )

    def test_render_log_created(self):

        with patch.object(
            renderer,
            "get_remotion_command",
            return_value=["node", "mock-cli.js"],
        ), patch.object(
            renderer.subprocess,
            "Popen",
            side_effect=self.mock_process,
        ):

            renderer.render_project(
                "renderer-test"
            )

        logs = list(
            (self.project_path / "reports")
            .glob("render_*.log")
        )

        self.assertEqual(len(logs), 1)

        content = logs[0].read_text(
            encoding="utf-8"
        )

        self.assertIn(
            "Rendering started",
            content,
        )

    def test_render_command_settings(self):

        with patch.object(
            renderer,
            "get_remotion_command",
            return_value=["node", "mock-cli.js"],
        ), patch.object(
            renderer.subprocess,
            "Popen",
            side_effect=self.mock_process,
        ) as mock_popen:

            renderer.render_project(
                "renderer-test",
                concurrency=1,
                scale=1.5,
            )

        command = mock_popen.call_args.args[0]

        self.assertIn(
            "--concurrency=1",
            command,
        )

        self.assertIn(
            "--scale=1.5",
            command,
        )

        self.assertIn(
            "--codec=h264",
            command,
        )

    # Rendering failures

    def test_failed_render(self):

        def failed_process(command, *args, **kwargs):

            return self.mock_process(
                command,
                *args,
                exit_code=1,
                create_output=False,
                **kwargs,
            )

        with patch.object(
            renderer,
            "get_remotion_command",
            return_value=["node", "mock-cli.js"],
        ), patch.object(
            renderer.subprocess,
            "Popen",
            side_effect=failed_process,
        ):

            with self.assertRaises(RuntimeError):

                renderer.render_project(
                    "renderer-test"
                )

        metadata = pm.load_project(
            "renderer-test"
        )

        self.assertEqual(
            metadata["status"],
            "failed",
        )

        self.assertEqual(
            metadata["renderCount"],
            0,
        )

        self.assertIsNotNone(
            metadata["lastError"]
        )

    def test_missing_output(self):

        def missing_output(command, *args, **kwargs):

            return self.mock_process(
                command,
                *args,
                create_output=False,
                **kwargs,
            )

        with patch.object(
            renderer,
            "get_remotion_command",
            return_value=["node", "mock-cli.js"],
        ), patch.object(
            renderer.subprocess,
            "Popen",
            side_effect=missing_output,
        ):

            with self.assertRaises(RuntimeError):

                renderer.render_project(
                    "renderer-test"
                )

        metadata = pm.load_project(
            "renderer-test"
        )

        self.assertEqual(
            metadata["status"],
            "failed",
        )

    def test_invalid_production_config(self):

        config_path = (
            self.project_path / "config.json"
        )

        self.config["scenes"] = []

        pm.write_json(
            config_path,
            self.config,
        )

        with self.assertRaises(ValueError):

            renderer.render_project(
                "renderer-test"
            )

        metadata = pm.load_project(
            "renderer-test"
        )

        self.assertEqual(
            metadata["status"],
            "failed",
        )

    def test_render_interruption(self):

        with patch.object(
            renderer,
            "get_remotion_command",
            return_value=["node", "mock-cli.js"],
        ), patch.object(
            renderer.subprocess,
            "Popen",
            side_effect=KeyboardInterrupt,
        ):

            with self.assertRaises(
                KeyboardInterrupt
            ):

                renderer.render_project(
                    "renderer-test"
                )

        metadata = pm.load_project(
            "renderer-test"
        )

        self.assertEqual(
            metadata["status"],
            "failed",
        )

        self.assertIn(
            "interrupted",
            metadata["lastError"].lower(),
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
