
"""Regression tests for decoded frame validation."""

import unittest

from scripts.pipeline.video_frame_validator import (
    VideoFrameValidator,
)

class VideoFrameValidatorTests(unittest.TestCase):

    def setUp(self):

        self.validator = VideoFrameValidator({
            "width": 320,
            "height": 240,
        })

    def inspect(self, timestamp=0.0, **overrides):

        frame = {
            "width": 320,
            "height": 240,
            "pixel_format": "yuv420p",
            "sample_aspect_ratio": "1:1",
            "timestamp": timestamp,
        }

        frame.update(overrides)

        self.validator.inspect(**frame)

    def test_valid_frame(self):

        self.inspect()

        self.assertEqual(
            self.validator.frame_count,
            1,
        )

    def test_valid_frame_sequence(self):

        for index in range(48):

            self.inspect(index / 24)

        result = self.validator.finish(48)

        self.assertEqual(result["frameCount"], 48)

    def test_zero_width(self):

        with self.assertRaises(ValueError):

            self.inspect(width=0)

    def test_negative_height(self):

        with self.assertRaises(ValueError):

            self.inspect(height=-1)

    def test_excessive_width(self):

        with self.assertRaises(ValueError):

            self.inspect(width=4097)

    def test_invalid_dimension_type(self):

        with self.assertRaises(ValueError):

            self.inspect(width=320.0)

    def test_resolution_change(self):

        self.inspect()

        with self.assertRaisesRegex(
            ValueError,
            "dimensions changed",
        ):

            self.inspect(
                1 / 24,
                width=640,
                height=480,
            )

    def test_unsupported_pixel_format(self):

        with self.assertRaises(ValueError):

            self.inspect(
                pixel_format="yuv420p10le"
            )

    def test_unsupported_aspect_ratio(self):

        with self.assertRaises(ValueError):

            self.inspect(
                sample_aspect_ratio="2:1"
            )

    def test_fraction_aspect_ratio(self):

        self.inspect(
            sample_aspect_ratio="1/1"
        )

        self.assertEqual(
            self.validator.frame_count,
            1,
        )

    def test_nan_timestamp(self):

        with self.assertRaises(ValueError):

            self.inspect(float("nan"))

    def test_infinite_timestamp(self):

        with self.assertRaises(ValueError):

            self.inspect(float("inf"))

    def test_invalid_timestamp_type(self):

        with self.assertRaises(ValueError):

            self.inspect("invalid")

    def test_duplicate_timestamp(self):

        self.inspect(0.0)

        with self.assertRaises(ValueError):

            self.inspect(0.0)

    def test_backwards_timestamp(self):

        self.inspect(1.0)

        with self.assertRaises(ValueError):

            self.inspect(0.5)

    def test_excessive_frame_rate(self):

        self.inspect(0.0)

        with self.assertRaisesRegex(
            ValueError,
            "Frame rate exceeds",
        ):

            self.inspect(1 / 120)

    def test_sixty_fps(self):

        for index in range(60):

            self.inspect(index / 60)

        self.validator.finish(60)

    def test_rounded_webm_timestamps(self):

        for index in range(60):

            timestamp = round(
                index / 60,
                3,
            )

            self.inspect(timestamp)

        self.validator.finish(60)

    def test_excessive_timeline(self):

        self.inspect(0.0)

        with self.assertRaisesRegex(
            ValueError,
            "timeline exceeds",
        ):

            self.inspect(61.0)

    def test_maximum_frame_count(self):

        for index in range(3600):

            self.inspect(index / 60)

        self.validator.finish(3600)

    def test_excessive_frame_count(self):

        for index in range(3600):

            self.inspect(index / 60)

        with self.assertRaisesRegex(
            ValueError,
            "Maximum frame count",
        ):

            self.inspect(60.0)

    def test_empty_frame_report(self):

        with self.assertRaises(ValueError):

            self.validator.finish(0)

    def test_frame_count_mismatch(self):

        self.inspect()

        with self.assertRaisesRegex(
            ValueError,
            "frame counts differ",
        ):

            self.validator.finish(2)

    def test_nonzero_start_timestamp(self):

        self.inspect(5.0)
        self.inspect(5.5)

        result = self.validator.finish(2)

        self.assertEqual(
            result["timestampSpan"],
            0.5,
        )

    def test_rejection_preserves_state(self):

        self.inspect(0.0)

        with self.assertRaises(ValueError):

            self.inspect(
                1 / 24,
                width=640,
            )

        self.assertEqual(
            self.validator.frame_count,
            1,
        )

        self.inspect(1 / 24)

        self.validator.finish(2)

if __name__ == "__main__":
    unittest.main()