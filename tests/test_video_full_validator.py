
"""Unit tests for combined video validation."""

import unittest
from unittest.mock import patch

from scripts.pipeline.video_full_validator import (
    validate_full_video,
)


MODULE = "scripts.pipeline.video_full_validator"


class VideoFullValidatorTests(unittest.TestCase):

    def setUp(self):
        self.media = b"test video"
        self.mime = "video/mp4"

        self.metadata = {
            "mimeType": self.mime,
            "codec": "h264",
            "width": 320,
            "height": 240,
            "durationInSeconds": 2.0,
            "fps": 24,
            "sizeBytes": len(self.media),
            "hasAudio": False,
            "pixelFormat": "yuv420p",
        }

    @patch(f"{MODULE}.decode_verified_video")
    @patch(f"{MODULE}.validate_video_bytes")
    def test_success(self, inspect, decode):

        inspect.return_value = self.metadata

        result = validate_full_video(
            self.media,
            self.mime,
        )

        self.assertEqual(result, self.metadata)

    @patch(f"{MODULE}.decode_verified_video")
    @patch(f"{MODULE}.validate_video_bytes")
    def test_metadata_inspected_once(
        self, inspect, decode
    ):

        inspect.return_value = self.metadata

        validate_full_video(
            self.media,
            self.mime,
        )

        inspect.assert_called_once_with(
            self.media,
            self.mime,
        )

    @patch(f"{MODULE}.decode_verified_video")
    @patch(f"{MODULE}.validate_video_bytes")
    def test_decoder_receives_metadata(
        self, inspect, decode
    ):

        inspect.return_value = self.metadata

        validate_full_video(
            self.media,
            self.mime,
        )

        decode.assert_called_once_with(
            self.media,
            self.mime,
            self.metadata,
        )

    @patch(f"{MODULE}.decode_verified_video")
    @patch(f"{MODULE}.validate_video_bytes")
    def test_metadata_failure(
        self, inspect, decode
    ):

        inspect.side_effect = ValueError(
            "Invalid metadata"
        )

        with self.assertRaisesRegex(
            ValueError,
            "Invalid metadata",
        ):
            validate_full_video(
                self.media,
                self.mime,
            )

        decode.assert_not_called()

    @patch(f"{MODULE}.decode_verified_video")
    @patch(f"{MODULE}.validate_video_bytes")
    def test_decode_failure(
        self, inspect, decode
    ):

        inspect.return_value = self.metadata

        decode.side_effect = ValueError(
            "Invalid video frames"
        )

        with self.assertRaisesRegex(
            ValueError,
            "Invalid video frames",
        ):
            validate_full_video(
                self.media,
                self.mime,
            )

    @patch(f"{MODULE}.decode_verified_video")
    @patch(f"{MODULE}.validate_video_bytes")
    def test_infrastructure_failure(
        self, inspect, decode
    ):

        inspect.return_value = self.metadata

        decode.side_effect = RuntimeError(
            "FFmpeg unavailable"
        )

        with self.assertRaisesRegex(
            RuntimeError,
            "FFmpeg unavailable",
        ):
            validate_full_video(
                self.media,
                self.mime,
            )


if __name__ == "__main__":
    unittest.main()
