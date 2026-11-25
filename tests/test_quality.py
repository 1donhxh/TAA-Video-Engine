
import copy
import unittest

from scripts.pipeline.quality_standards import (
    evaluate_quality,
)

from scripts.pipeline.quality_check import (
    parse_number,
    parse_frame_rate,
)


class TestQualityStandards(unittest.TestCase):

    def setUp(self):

        self.report = {
            "format": "mov,mp4,m4a,3gp,3g2,mj2",
            "durationSeconds": 40.0,
            "sizeBytes": 5000000,
            "video": {
                "present": True,
                "codec": "h264",
                "width": 720,
                "height": 1280,
                "aspectRatio": "9:16",
                "fps": 30.0,
                "pixelFormat": "yuv420p",
            },
            "audio": {
                "present": True,
                "codec": "aac",
                "sampleRate": 48000,
                "channels": 2,
            },
            "integrity": {
                "passed": True,
                "exitCode": 0,
                "errors": "",
            },
        }

    def evaluate(self, report=None, **kwargs):

        settings = {
            "expected_width": 720,
            "expected_height": 1280,
            "expected_fps": 30,
            "require_audio": True,
            "require_integrity": True,
        }

        settings.update(kwargs)

        return evaluate_quality(
            report=(
                self.report
                if report is None
                else report
            ),
            **settings,
        )

    def assert_failed_check(self, name):

        result = self.evaluate()

        self.assertFalse(result["passed"])

        failed_names = [
            check["name"]
            for check in result["checks"]
            if not check["passed"]
        ]

        self.assertIn(name, failed_names)

    # Valid exports

    def test_valid_video(self):

        result = self.evaluate()

        self.assertTrue(result["passed"])
        self.assertEqual(result["totalChecks"], 14)
        self.assertEqual(result["failedChecks"], 0)

    def test_full_range_pixel_format(self):

        self.report["video"]["pixelFormat"] = (
            "yuvj420p"
        )

        self.assertTrue(
            self.evaluate()["passed"]
        )

    def test_full_hd_video(self):

        self.report["video"]["width"] = 1080
        self.report["video"]["height"] = 1920

        result = self.evaluate(
            expected_width=1080,
            expected_height=1920,
        )

        self.assertTrue(result["passed"])

    def test_silent_video_allowed(self):

        self.report["audio"] = {
            "present": False
        }

        result = self.evaluate(
            require_audio=False
        )

        self.assertTrue(result["passed"])

    def test_quick_quality_check(self):

        self.report.pop("integrity")

        result = self.evaluate(
            require_integrity=False
        )

        self.assertTrue(result["passed"])
        self.assertEqual(result["totalChecks"], 13)

    # Invalid exports

    def test_missing_video_stream(self):

        self.report["video"]["present"] = False

        self.assert_failed_check("Video stream")

    def test_invalid_container(self):

        self.report["format"] = "avi"

        self.assert_failed_check("MP4 container")

    def test_wrong_resolution(self):

        self.report["video"]["width"] = 1080

        self.assert_failed_check("Resolution")

    def test_wrong_aspect_ratio(self):

        self.report["video"]["aspectRatio"] = (
            "16:9"
        )

        self.assert_failed_check("Aspect ratio")

    def test_wrong_frame_rate(self):

        self.report["video"]["fps"] = 24

        self.assert_failed_check("Frame rate")

    def test_wrong_video_codec(self):

        self.report["video"]["codec"] = "vp9"

        self.assert_failed_check("Video codec")

    def test_unsupported_pixel_format(self):

        self.report["video"]["pixelFormat"] = (
            "yuv444p"
        )

        self.assert_failed_check("Pixel format")

    def test_video_too_long(self):

        self.report["durationSeconds"] = 61

        self.assert_failed_check("Duration range")

    def test_video_too_short(self):

        self.report["durationSeconds"] = 0.5

        self.assert_failed_check("Duration range")

    def test_wrong_expected_duration(self):

        result = self.evaluate(
            expected_duration=45
        )

        self.assertFalse(result["passed"])

        failed_names = [
            check["name"]
            for check in result["checks"]
            if not check["passed"]
        ]

        self.assertIn(
            "Expected duration",
            failed_names,
        )

    def test_missing_required_audio(self):

        self.report["audio"]["present"] = False

        self.assert_failed_check("Audio stream")

    def test_invalid_audio_specifications(self):

        self.report["audio"]["codec"] = "mp3"
        self.report["audio"]["sampleRate"] = 22050
        self.report["audio"]["channels"] = 6

        result = self.evaluate()

        self.assertFalse(result["passed"])
        self.assertEqual(result["failedChecks"], 3)

    def test_corrupted_media(self):

        self.report["integrity"]["passed"] = False

        self.assert_failed_check("Media integrity")


class TestMediaParsing(unittest.TestCase):

    def test_number_parsing(self):

        cases = [
            ("40.5", 40.5),
            ("invalid", 0.0),
            (None, 0.0),
            ("NaN", 0.0),
            ("Infinity", 0.0),
        ]

        for value, expected in cases:

            with self.subTest(value=value):

                self.assertEqual(
                    parse_number(value),
                    expected,
                )

    def test_frame_rate_parsing(self):

        cases = [
            ("30/1", 30.0),
            ("60/1", 60.0),
            ("30000/1001", 30000 / 1001),
            ("0/0", 0.0),
            ("invalid", 0.0),
        ]

        for value, expected in cases:

            with self.subTest(value=value):

                self.assertAlmostEqual(
                    parse_frame_rate(value),
                    expected,
                    places=5,
                )


if __name__ == "__main__":
    unittest.main(verbosity=2)
