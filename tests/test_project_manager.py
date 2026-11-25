
import copy
import json
import tempfile
import unittest

from pathlib import Path
from unittest.mock import patch

from scripts.pipeline import project_manager as pm

from scripts.pipeline.validator import load_config


ROOT = Path(__file__).resolve().parents[1]

CONFIG_PATH = (
    ROOT / "src" / "data" / "videos"
    / "dynamic-example.json"
)


class TestProjectManager(unittest.TestCase):

    @classmethod
    def setUpClass(cls):

        cls.original_config = load_config(
            CONFIG_PATH
        )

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

        self.config["id"] = "test-project"

        self.config_path = (
            self.workspace / "config.json"
        )

        self.save_config()

    def save_config(self):

        self.config_path.write_text(
            json.dumps(
                self.config,
                indent=2,
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )

    def create_project(self):

        return pm.create_project(
            self.config_path
        )

    # Project creation

    def test_create_project(self):

        path = self.create_project()

        self.assertTrue(path.is_dir())

        self.assertTrue(
            (path / "config.json").is_file()
        )

        self.assertTrue(
            (path / "metadata.json").is_file()
        )

        self.assertTrue(
            (path / "exports").is_dir()
        )

        self.assertTrue(
            (path / "reports").is_dir()
        )

    def test_initial_metadata(self):

        self.create_project()

        metadata = pm.load_project(
            "test-project"
        )

        self.assertEqual(
            metadata["status"],
            "validated",
        )

        self.assertEqual(
            metadata["renderCount"],
            0,
        )

        self.assertIsNone(
            metadata["lastRender"]
        )

    def test_duplicate_project(self):

        self.create_project()

        with self.assertRaises(FileExistsError):

            self.create_project()

    def test_invalid_configuration(self):

        self.config["scenes"] = []

        self.save_config()

        with self.assertRaises(ValueError):

            self.create_project()

    # Project security

    def test_invalid_project_id(self):

        with self.assertRaises(ValueError):

            pm.get_project_path("../outside")

    def test_reserved_project_id(self):

        with self.assertRaises(ValueError):

            pm.get_project_path("CON")

    def test_missing_project(self):

        with self.assertRaises(FileNotFoundError):

            pm.load_project("missing-project")

    # Project listing and status

    def test_list_projects(self):

        self.create_project()

        projects = pm.list_projects()

        self.assertEqual(len(projects), 1)

        self.assertEqual(
            projects[0]["id"],
            "test-project",
        )

    def test_empty_project_list(self):

        self.assertEqual(
            pm.list_projects(),
            [],
        )

    def test_update_status(self):

        self.create_project()

        metadata = pm.update_status(
            "test-project",
            "narration-ready",
            "Narration verified.",
        )

        self.assertEqual(
            metadata["status"],
            "narration-ready",
        )

        self.assertEqual(
            len(metadata["history"]),
            2,
        )

    def test_invalid_status(self):

        self.create_project()

        with self.assertRaises(ValueError):

            pm.update_status(
                "test-project",
                "invalid-status",
            )

    def test_failure_tracking(self):

        self.create_project()

        metadata = pm.update_status(
            "test-project",
            "failed",
            "Test render failure.",
        )

        self.assertEqual(
            metadata["lastError"],
            "Test render failure.",
        )

    # Automated initialization

    def test_ensure_new_project(self):

        path = pm.ensure_project(
            self.config_path
        )

        self.assertTrue(path.is_dir())

    def test_ensure_existing_project(self):

        original_path = self.create_project()

        reused_path = pm.ensure_project(
            self.config_path
        )

        self.assertEqual(
            original_path,
            reused_path,
        )

    def test_changed_configuration(self):

        self.create_project()

        self.config["title"] = "Changed title"

        self.save_config()

        with self.assertRaises(ValueError):

            pm.ensure_project(
                self.config_path
            )

    # Production props

    def test_prepare_props(self):

        self.create_project()

        props_path = pm.prepare_props(
            "test-project"
        )

        self.assertTrue(props_path.is_file())

        props = pm.read_json(props_path)

        self.assertEqual(
            props["config"],
            self.config,
        )

    def test_props_utf8(self):

        self.config["title"] = "$1,000 ÷ 1.05"

        self.save_config()

        self.create_project()

        props_path = pm.prepare_props(
            "test-project"
        )

        raw = props_path.read_bytes()

        self.assertFalse(
            raw.startswith(b"\xef\xbb\xbf")
        )

        props = pm.read_json(props_path)

        self.assertEqual(
            props["config"]["title"],
            "$1,000 ÷ 1.05",
        )

    # Render tracking

    def test_record_render(self):

        path = self.create_project()

        output = (
            path / "exports" / "test.mp4"
        )

        output.write_bytes(
            b"test-render-placeholder"
        )

        metadata = pm.record_render(
            "test-project",
            output,
            {
                "width": 720,
                "height": 1280,
                "fps": 30,
            },
        )

        self.assertEqual(
            metadata["renderCount"],
            1,
        )

        self.assertEqual(
            metadata["status"],
            "rendered",
        )

        self.assertEqual(
            metadata["lastRender"]["file"],
            str(output.resolve()),
        )

    def test_missing_render(self):

        self.create_project()

        with self.assertRaises(FileNotFoundError):

            pm.record_render(
                "test-project",
                self.workspace / "missing.mp4",
            )


if __name__ == "__main__":

    unittest.main(verbosity=2)
