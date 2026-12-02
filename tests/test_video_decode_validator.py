
"""Video decode completeness regression tests."""

import unittest

from scripts.pipeline.video_decode_validator import (
    parse_decode_progress,
    verify_decode_completeness,
)


def progress(
    frames=48,
    duration=2000000,
    status="end",
):

    return (
        f"frame={frames}\n"
        f"out_time_us={duration}\n"
        f"progress={status}\n"
    )


class VideoDecodeProgressTests(unittest.TestCase):

    def test_valid_progress(self):

        result = parse_decode_progress(
            progress()
        )

        self.assertEqual(
            result["frameCount"],
            48,
        )

        self.assertEqual(
            result["durationInSeconds"],
            2.0,
        )

    def test_multiple_progress_reports(self):

        report = (
            progress(24, 1000000, "continue")
            + progress()
        )

        result = parse_decode_progress(report)

        self.assertEqual(
            result["frameCount"],
            48,
        )

    def test_missing_completion(self):

        with self.assertRaises(ValueError):

            parse_decode_progress(
                progress(status="continue")
            )

    def test_empty_progress(self):

        with self.assertRaises(ValueError):

            parse_decode_progress("")

    def test_zero_frames(self):

        with self.assertRaises(ValueError):

            parse_decode_progress(
                progress(frames=0)
            )

    def test_negative_frames(self):

        with self.assertRaises(ValueError):

            parse_decode_progress(
                progress(frames=-1)
            )

    def test_frame_limit(self):

        result = parse_decode_progress(
            progress(
                frames=3600,
                duration=60000000,
            )
        )

        self.assertEqual(
            result["frameCount"],
            3600,
        )

    def test_excessive_frames(self):

        with self.assertRaises(ValueError):

            parse_decode_progress(
                progress(frames=3601)
            )

    def test_invalid_frame_count(self):

        with self.assertRaises(ValueError):

            parse_decode_progress(
                progress(frames="invalid")
            )

    def test_missing_duration(self):

        with self.assertRaises(ValueError):

            parse_decode_progress(
                "frame=48\nprogress=end\n"
            )

    def test_zero_duration(self):

        with self.assertRaises(ValueError):

            parse_decode_progress(
                progress(duration=0)
            )

    def test_negative_duration(self):

        with self.assertRaises(ValueError):

            parse_decode_progress(
                progress(duration=-1)
            )


class VideoDecodeCompletenessTests(unittest.TestCase):

    def setUp(self):

        self.expected = {
            "durationInSeconds": 2.0,
            "fps": 24.0,
        }

    def test_complete_video(self):

        verify_decode_completeness(
            {
                "frameCount": 48,
                "durationInSeconds": 2.0,
            },
            self.expected,
        )

    def test_minor_timestamp_difference(self):

        verify_decode_completeness(
            {
                "frameCount": 48,
                "durationInSeconds": 1.95,
            },
            self.expected,
        )

    def test_truncated_video(self):

        with self.assertRaises(ValueError):

            verify_decode_completeness(
                {
                    "frameCount": 24,
                    "durationInSeconds": 1.0,
                },
                self.expected,
            )

    def test_excessive_duration(self):

        with self.assertRaises(ValueError):

            verify_decode_completeness(
                {
                    "frameCount": 72,
                    "durationInSeconds": 3.0,
                },
                self.expected,
            )

    def test_excessive_average_frame_rate(self):

        with self.assertRaises(ValueError):

            verify_decode_completeness(
                {
                    "frameCount": 240,
                    "durationInSeconds": 2.0,
                },
                self.expected,
            )


if __name__ == "__main__":
    unittest.main()
