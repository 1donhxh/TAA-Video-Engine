
import copy
import json
import shutil
import tempfile
import unittest
from pathlib import Path

from scripts.pipeline.validator import (
    load_config,
    needs_generated_narration,
    validate_config,
    validate_file,
)

from scripts.pipeline.asset_validator import (
    validate_assets,
    validate_asset,
    validate_media,
    AUDIO_EXTENSIONS,
)

from scripts.pipeline.property_validator import (
    validate_properties,
)

from scripts.pipeline.manifest_validator import (
    load_manifest,
    get_manifest_path,
    validate_manifest,
)


ROOT = Path(__file__).resolve().parents[1]

CONFIG_PATH = (
    ROOT / "src" / "data" / "videos" / "dynamic-example.json"
)


class TestVideoValidator(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.original_config = load_config(CONFIG_PATH)

    def setUp(self):
        self.config = copy.deepcopy(self.original_config)

    # -----------------------------------------
    # Configuration tests
    # -----------------------------------------

    def test_valid_configuration(self):
        self.assertEqual(
            validate_file(CONFIG_PATH), []
        )

    def test_studio_backup_loads_a_separate_config(self):
        backup = {
            "format": "taa-studio-project-backup",
            "version": 1,
            "project": {"id": self.config["id"], "name": self.config["title"], "config": self.config},
        }
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "backup.json"
            original = json.dumps(backup)
            source.write_text(original, encoding="utf-8")
            self.assertEqual(load_config(source), {**self.config, "preserveSceneTiming": True})
            self.assertEqual(source.read_text(encoding="utf-8"), original)
            backup["version"] = 2
            source.write_text(json.dumps(backup), encoding="utf-8")
            self.assertIn("Unsupported Studio backup version", validate_file(source)[0])

    def test_embedded_media_and_missing_public_reference_errors(self):
        self.config["scenes"][0]["elements"].extend([
            {"id": "wrong-type", "type": "image", "src": "data:audio/wav;base64,AAAA"},
            {"id": "bad-base64", "type": "image", "src": "data:image/png;base64,!!!!"},
            {"id": "missing-raster", "type": "image", "src": "images/missing-embedded-validation-fixture.png"},
        ])
        errors = "\n".join(validate_assets(self.config))
        self.assertIn("Unsupported embedded image type", errors)
        self.assertIn("Invalid embedded media base64", errors)
        self.assertIn("Asset not found: images/missing-embedded-validation-fixture.png", errors)

    def test_recorded_narration_takes_precedence_over_script(self):
        scene = self.config["scenes"][0]
        scene["narration"] = "Existing script"
        self.assertTrue(needs_generated_narration(scene))
        scene["recordedNarration"] = {"durationInSeconds": 2, "trimIn": 1, "trimOut": 3}
        self.assertFalse(needs_generated_narration(scene))
        self.assertTrue(any("Invalid recorded narration duration or trim" in error
                            for error in validate_properties(self.config)))

    @unittest.skipUnless(shutil.which("ffmpeg"), "FFmpeg is required to decode embedded media.")
    def test_canonical_base64_with_corrupt_media_bytes_is_rejected(self):
        errors = validate_media("data:image/png;base64,AAAA", "Image", "image")
        self.assertIn("could not be decoded as image/png", errors[0])

    def test_oversize_embedded_audio_is_rejected_before_decode(self):
        source = "data:audio/wav;base64," + "AAAA" * (1024 * 1024 + 1)
        self.assertIn("exceeds the size limit", validate_media(source, "Audio", "audio")[0])

    def test_missing_video_id(self):
        del self.config["id"]

        errors = validate_config(self.config)

        self.assertTrue(
            any("Video ID" in error for error in errors)
        )

    def test_invalid_video_id(self):
        self.config["id"] = "../invalid"

        self.assertTrue(
            validate_config(self.config)
        )

    def test_missing_title(self):
        del self.config["title"]

        self.assertTrue(
            validate_config(self.config)
        )

    def test_invalid_width(self):
        self.config["settings"]["width"] = -720

        self.assertTrue(
            validate_config(self.config)
        )

    def test_odd_video_width(self):
        self.config["settings"]["width"] = 721

        self.assertTrue(
            validate_config(self.config)
        )

    def test_invalid_fps(self):
        self.config["settings"]["fps"] = 0

        self.assertTrue(
            validate_config(self.config)
        )

    def test_empty_scenes(self):
        self.config["scenes"] = []

        self.assertTrue(
            validate_config(self.config)
        )

    # -----------------------------------------
    # Scene tests
    # -----------------------------------------

    def test_duplicate_scene_id(self):
        duplicate = copy.deepcopy(
            self.config["scenes"][0]
        )

        self.config["scenes"].append(duplicate)

        errors = validate_config(self.config)

        self.assertTrue(
            any(
                "Duplicate scene ID" in error
                for error in errors
            )
        )

    def test_negative_scene_duration(self):
        self.config["scenes"][0][
            "durationInSeconds"
        ] = -5

        self.assertTrue(
            validate_config(self.config)
        )

    def test_invalid_narration_type(self):
        self.config["scenes"][0]["narration"] = 123

        self.assertTrue(
            validate_config(self.config)
        )

    # -----------------------------------------
    # Element tests
    # -----------------------------------------

    def test_duplicate_element_id(self):
        elements = self.config["scenes"][0]["elements"]

        elements.append(
            copy.deepcopy(elements[0])
        )

        self.assertTrue(
            validate_config(self.config)
        )

    def test_unsupported_element_type(self):
        self.config["scenes"][0]["elements"][0][
            "type"
        ] = "unsupported"

        self.assertTrue(
            validate_config(self.config)
        )

    def test_invalid_position(self):
        self.config["scenes"][0]["elements"][0][
            "position"
        ]["x"] = 150

        self.assertTrue(
            validate_config(self.config)
        )

    def test_negative_start_frame(self):
        self.config["scenes"][0]["elements"][0][
            "start"
        ] = -10

        self.assertTrue(
            validate_config(self.config)
        )

    def test_missing_text(self):
        del self.config["scenes"][0]["elements"][0][
            "text"
        ]

        self.assertTrue(
            validate_config(self.config)
        )

    # -----------------------------------------
    # Advanced property tests
    # -----------------------------------------

    def test_invalid_font_size(self):
        self.config["scenes"][0]["elements"][0][
            "fontSize"
        ] = -50

        self.assertTrue(
            validate_properties(self.config)
        )

    def test_vector_shape_ids(self):
        shape = {"id": "prop", "type": "shape", "position": {"x": 50, "y": 50}}
        self.config["scenes"][0]["elements"] = [shape]
        for kind in ("arrow", "phone", "laptop", "triangle", "star", "monitor", "tablet", "controller", "headphones", "smartwatch", "air-conditioner", "battery", "router", "television", "banknote", "coin", "wallet", "bank", "lightbulb", "rectangle", "circle", "line"):
            with self.subTest(kind=kind):
                shape["shape"] = kind
                self.assertEqual(validate_properties(self.config), [])
        shape["shape"] = "unknown"
        self.assertTrue(validate_properties(self.config))

    def data_element(self, kind, **properties):
        return {
            "id": "data-test",
            "type": kind,
            "position": {"x": 50, "y": 50},
            **properties,
        }

    def test_valid_data_elements(self):
        elements = [
            self.data_element(
                "pie-chart",
                data=[
                    {"label": "A", "value": 60, "color": "#FBC32E"},
                    {"label": "B", "value": 40, "color": "#22C55E"},
                    {"label": "C", "value": 0},
                ],
                width=560,
                height=480,
                innerRadius=0.5,
                showLegend=True,
                showPercentages=True,
                showLabels=True,
                duration=30,
                backgroundColor="#101827",
                textColor="#FFFFFF",
            ),
            self.data_element(
                "line-chart",
                data=[
                    {"label": "Jan", "value": -20},
                    {"label": "Feb", "value": 0},
                    {"label": "Mar", "value": 80},
                ],
                width=560,
                height=360,
                strokeWidth=4,
                color="#FBC32E",
                showPoints=True,
                showGrid=True,
                showLabels=True,
                showValues=True,
                prefix="$",
                suffix="",
                duration=30,
            ),
            self.data_element(
                "progress-bar",
                label="Completion",
                value=75.25,
                width=520,
                height=40,
                decimals=2,
                color="#FBC32E",
                trackColor="#94A3B8",
                textColor="#222222",
                fontSize=48,
                borderRadius=20,
                showValue=True,
                duration=30,
                **{"from": 0},
            ),
        ]

        for element in elements:
            with self.subTest(kind=element["type"]):
                self.config["scenes"][0]["elements"] = [element]
                self.assertEqual(validate_config(self.config), [])
                self.assertEqual(validate_properties(self.config), [])

    def test_invalid_pie_chart_properties(self):
        valid = [{"label": "A", "value": 50}]
        cases = [
            {"data": []},
            {"data": None},
            {"data": "invalid"},
            {"data": valid * 9},
            {"data": [None]},
            {"data": [{"value": 50}]},
            {"data": [{"label": 123, "value": 50}]},
            {"data": [{"label": "A"}]},
            {"data": [{"label": "A", "value": -1}]},
            {"data": [{"label": "A", "value": 0}]},
            {"data": [{"label": "A", "value": True}]},
            {"data": [{"label": "A", "value": float("nan")}]},
            {"data": [{"label": "A", "value": float("inf")}]},
            {"data": [{"label": "A", "value": 1e9 + 1}]},
            {"data": [{"label": "A", "value": 50, "color": "invalid"}]},
            {"innerRadius": -0.1},
            {"innerRadius": 0.81},
            {"showLegend": "true"},
            {"showPercentages": 1},
            {"showLabels": None},
            {"backgroundColor": "invalid"},
            {"textColor": "#XYZ"},
            {"title": 123},
            {"width": 149},
            {"height": 4097},
            {"duration": 3601},
            {"duration": 1.5},
        ]

        for changes in cases:
            with self.subTest(changes=changes):
                element = self.data_element("pie-chart", data=valid)
                element.update(changes)
                self.config["scenes"][0]["elements"] = [element]
                self.assertTrue(validate_properties(self.config))

    def test_invalid_line_chart_properties(self):
        valid = [{"label": "A", "value": -50}]
        cases = [
            {"data": []},
            {"data": None},
            {"data": valid * 9},
            {"data": [False]},
            {"data": [{"value": 50}]},
            {"data": [{"label": "A"}]},
            {"data": [{"label": "A", "value": True}]},
            {"data": [{"label": "A", "value": float("nan")}]},
            {"data": [{"label": "A", "value": -1e9 - 1}]},
            {"data": [{"label": "A", "value": 1e9 + 1}]},
            {"strokeWidth": 0},
            {"strokeWidth": 21},
            {"showPoints": 1},
            {"showGrid": "false"},
            {"showLabels": None},
            {"showValues": 0},
            {"prefix": 123},
            {"suffix": False},
            {"color": "invalid"},
            {"backgroundColor": "invalid"},
            {"textColor": "invalid"},
            {"width": 149},
            {"height": 4097},
            {"duration": 3601},
        ]

        for changes in cases:
            with self.subTest(changes=changes):
                element = self.data_element("line-chart", data=valid)
                element.update(changes)
                self.config["scenes"][0]["elements"] = [element]
                self.assertTrue(validate_properties(self.config))

    def test_invalid_progress_bar_properties(self):
        cases = [
            {"value": -1},
            {"value": 101},
            {"value": True},
            {"value": None},
            {"value": float("nan")},
            {"value": float("inf")},
            {"from": -1},
            {"from": 101},
            {"from": False},
            {"decimals": -1},
            {"decimals": 3},
            {"decimals": 1.5},
            {"decimals": True},
            {"fontSize": 0},
            {"fontSize": 301},
            {"borderRadius": -1},
            {"borderRadius": 1000},
            {"width": 0},
            {"height": 4097},
            {"duration": 3601},
            {"showValue": "true"},
            {"label": 123},
            {"color": "invalid"},
            {"trackColor": "invalid"},
            {"textColor": "invalid"},
        ]

        for changes in cases:
            with self.subTest(changes=changes):
                element = self.data_element("progress-bar", value=75)
                element.update(changes)
                self.config["scenes"][0]["elements"] = [element]
                self.assertTrue(validate_properties(self.config))

    def test_missing_required_data_properties(self):
        for kind in ("pie-chart", "line-chart", "progress-bar"):
            with self.subTest(kind=kind):
                element = self.data_element(kind)
                self.config["scenes"][0]["elements"] = [element]
                self.assertTrue(validate_properties(self.config))

    def test_data_element_boundary_values(self):
        elements = [
            self.data_element(
                "pie-chart",
                data=[{"label": "", "value": 1e9}],
                innerRadius=0.8,
                duration=3600,
            ),
            self.data_element(
                "line-chart",
                data=[
                    {"label": "Min", "value": -1e9},
                    {"label": "Max", "value": 1e9},
                ],
                strokeWidth=20,
            ),
            self.data_element(
                "progress-bar",
                value=0,
                decimals=0,
                **{"from": 100},
            ),
            self.data_element(
                "progress-bar",
                value=100,
                decimals=2,
                **{"from": 0},
            ),
        ]

        for element in elements:
            with self.subTest(element=element):
                self.config["scenes"][0]["elements"] = [element]
                self.assertEqual(validate_config(self.config), [])
                self.assertEqual(validate_properties(self.config), [])


    def test_invalid_animation(self):
        self.config["scenes"][0]["elements"][0][
            "animation"
        ] = "unsupported"

        self.assertTrue(
            validate_properties(self.config)
        )

    def test_invalid_color(self):
        self.config["settings"]["background"][
            "color"
        ] = "#INVALID"

        self.assertTrue(
            validate_properties(self.config)
        )

    def test_invalid_music_volume(self):
        self.config["settings"]["audio"]["music"][
            "volume"
        ] = 2.5

        self.assertTrue(
            validate_properties(self.config)
        )

    def test_invalid_caption_word_count(self):
        self.config["settings"]["captions"][
            "maxWords"
        ] = 0

        self.assertTrue(
            validate_properties(self.config)
        )

    # -----------------------------------------
    # Asset tests
    # -----------------------------------------

    def test_valid_assets(self):
        self.assertEqual(
            validate_assets(self.config), []
        )

    def test_missing_music(self):
        self.config["settings"]["audio"]["music"][
            "src"
        ] = "audio/music/__missing_test__.mp3"

        errors = validate_assets(self.config)

        self.assertTrue(
            any(
                "Asset not found" in error
                for error in errors
            )
        )

    def test_path_traversal(self):
        errors = validate_asset(
            "../outside.mp3",
            "Test asset",
            AUDIO_EXTENSIONS,
        )

        self.assertTrue(errors)

    def test_absolute_path(self):
        errors = validate_asset(
            "C:/outside.mp3",
            "Test asset",
            AUDIO_EXTENSIONS,
        )

        self.assertTrue(errors)

    def test_unsupported_asset_extension(self):
        errors = validate_asset(
            "audio/test.exe",
            "Test asset",
            AUDIO_EXTENSIONS,
        )

        self.assertTrue(
            any(
                "Unsupported file format" in error
                for error in errors
            )
        )

    # -----------------------------------------
    # JSON and encoding tests
    # -----------------------------------------

    def test_utf8_encoding(self):
        with tempfile.TemporaryDirectory() as folder:

            path = Path(folder) / "utf8.json"

            self.config["title"] = "$1,000 ÷ 1.05"

            path.write_text(
                json.dumps(
                    self.config,
                    ensure_ascii=False,
                ),
                encoding="utf-8",
            )

            loaded = load_config(path)

            self.assertEqual(
                loaded["title"],
                "$1,000 ÷ 1.05",
            )

    def test_utf8_bom_encoding(self):
        with tempfile.TemporaryDirectory() as folder:

            path = Path(folder) / "bom.json"

            path.write_text(
                json.dumps(self.config),
                encoding="utf-8-sig",
            )

            self.assertEqual(
                load_config(path),
                self.config,
            )

    def test_invalid_json(self):
        with tempfile.TemporaryDirectory() as folder:

            path = Path(folder) / "invalid.json"

            path.write_text(
                "{invalid json",
                encoding="utf-8",
            )

            self.assertTrue(
                validate_file(path)
            )


class TestNarrationManifest(unittest.TestCase):

    @classmethod
    def setUpClass(cls):

        cls.original_config = load_config(CONFIG_PATH)

        manifest_path = get_manifest_path(
            cls.original_config["id"]
        )

        if not manifest_path.is_file():
            raise unittest.SkipTest(
                "Generated narration manifest is unavailable."
            )

        cls.original_manifest = load_manifest(
            manifest_path
        )

    def setUp(self):

        self.config = copy.deepcopy(
            self.original_config
        )

        self.manifest = copy.deepcopy(
            self.original_manifest
        )

    def test_valid_manifest(self):
        self.assertEqual(
            validate_manifest(
                self.config,
                self.manifest,
            ),
            [],
        )

    def test_outdated_narration(self):
        self.config["scenes"][0]["narration"] = (
            "Changed narration for testing."
        )

        errors = validate_manifest(
            self.config,
            self.manifest,
        )

        self.assertTrue(
            any(
                "outdated" in error.lower()
                for error in errors
            )
        )

    def test_wrong_video_id(self):
        self.manifest["videoId"] = "wrong-video"

        self.assertTrue(
            validate_manifest(
                self.config,
                self.manifest,
            )
        )

    def test_missing_narration_entry(self):
        self.manifest["scenes"].pop(0)

        self.assertTrue(
            validate_manifest(
                self.config,
                self.manifest,
            )
        )

    def test_duplicate_narration_entry(self):
        self.manifest["scenes"].append(
            copy.deepcopy(
                self.manifest["scenes"][0]
            )
        )

        self.assertTrue(
            validate_manifest(
                self.config,
                self.manifest,
            )
        )

    def test_invalid_audio_duration(self):
        self.manifest["scenes"][0][
            "audioDuration"
        ] = -5

        self.assertTrue(
            validate_manifest(
                self.config,
                self.manifest,
            )
        )

    def test_missing_narration_audio(self):
        self.manifest["scenes"][0]["audio"] = (
            "audio/narration/__missing_test__.mp3"
        )

        self.assertTrue(
            validate_manifest(
                self.config,
                self.manifest,
            )
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
