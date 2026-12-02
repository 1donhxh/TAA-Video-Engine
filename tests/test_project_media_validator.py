
"""Regression tests for reusable raster project media."""

import base64
import copy
import shutil
import subprocess
import unittest

from scripts.pipeline.embedded_media import validate_embedded

from scripts.pipeline.project_media_validator import (
    validate_project_media,
    validate_raster_asset,
    validate_image_reference,
)

from scripts.pipeline.quality_check import get_ffmpeg


def generate_image(
    codec: str,
    width: int = 64,
    height: int = 48,
) -> bytes:
    command = [
        get_ffmpeg(),
        "-nostdin",
        "-v", "error",
        "-f", "lavfi",
        "-i", f"color=c=red:s={width}x{height}:r=1",
        "-frames:v", "1",
        "-threads", "1",
        "-c:v", codec,
        "-f", "image2pipe",
        "pipe:1",
    ]

    result = subprocess.run(
        command,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        timeout=20,
        check=True,
    )

    if not result.stdout:
        raise RuntimeError("FFmpeg generated an empty image.")

    return result.stdout


@unittest.skipUnless(
    shutil.which("ffmpeg"),
    "FFmpeg is required for real-image regression tests.",
)
class TestProjectMediaValidator(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.images = {
            "image/png": generate_image("png"),
            "image/jpeg": generate_image("mjpeg"),
            "image/webp": generate_image("libwebp"),
        }

    def make_asset(
        self,
        mime="image/png",
        asset_id="asset-1",
        media=None,
        width=64,
        height=48,
    ):
        if media is None:
            media = self.images[mime]

        payload = base64.b64encode(media).decode("ascii")

        return {
            "id": asset_id,
            "name": "Regression Image",
            "type": "image",
            "mimeType": mime,
            "src": f"data:{mime};base64,{payload}",
            "sizeBytes": len(media),
            "width": width,
            "height": height,
            "createdAt": "2026-11-27T00:00:00.000Z",
        }

    def test_valid_png(self):
        validate_raster_asset(
            self.make_asset("image/png")
        )

    def test_valid_jpeg(self):
        validate_raster_asset(
            self.make_asset("image/jpeg")
        )

    def test_valid_webp(self):
        validate_raster_asset(
            self.make_asset("image/webp")
        )

    def test_incorrect_declared_width(self):
        for mime in self.images:
            with self.subTest(mime=mime):
                asset = self.make_asset(
                    mime,
                    width=65,
                )

                with self.assertRaisesRegex(
                    ValueError,
                    "do not match decoded dimensions",
                ):
                    validate_raster_asset(asset)

    def test_incorrect_declared_height(self):
        for mime in self.images:
            with self.subTest(mime=mime):
                asset = self.make_asset(
                    mime,
                    height=49,
                )

                with self.assertRaisesRegex(
                    ValueError,
                    "do not match decoded dimensions",
                ):
                    validate_raster_asset(asset)

    def test_actual_dimension_limit(self):
        media = generate_image(
            "png",
            width=4098,
            height=16,
        )

        asset = self.make_asset(
            media=media,
            width=4096,
            height=16,
        )

        with self.assertRaisesRegex(
            ValueError,
            "Decoded image dimensions exceed",
        ):
            validate_raster_asset(asset)

    def test_invalid_declared_dimensions(self):
        for width in (0, -1, 4097, True, 1.5):
            with self.subTest(width=width):
                asset = self.make_asset(width=width)

                with self.assertRaisesRegex(
                    ValueError,
                    "Invalid asset dimensions",
                ):
                    validate_raster_asset(asset)

    def test_corrupted_png(self):
        asset = self.make_asset(
            media=b"\x89PNG\r\n\x1a\n",
        )

        with self.assertRaises(ValueError):
            validate_raster_asset(asset)

    def test_corrupted_jpeg(self):
        asset = self.make_asset(
            mime="image/jpeg",
            media=b"\xff\xd8\xff",
        )

        with self.assertRaises(ValueError):
            validate_raster_asset(asset)

    def test_corrupted_webp(self):
        asset = self.make_asset(
            mime="image/webp",
            media=b"RIFF\x04\x00\x00\x00WEBP",
        )

        with self.assertRaises(ValueError):
            validate_raster_asset(asset)

    def test_incorrect_declared_format(self):
        asset = self.make_asset(
            mime="image/jpeg",
            media=self.images["image/png"],
        )

        with self.assertRaisesRegex(
            ValueError,
            "do not match the declared format",
        ):
            validate_raster_asset(asset)

    def test_incorrect_declared_size(self):
        asset = self.make_asset()
        asset["sizeBytes"] += 1

        with self.assertRaises(ValueError):
            validate_raster_asset(asset)

    def test_legacy_project(self):
        index, errors = validate_project_media({})

        self.assertEqual(index, {})
        self.assertEqual(errors, [])

    def test_empty_library(self):
        index, errors = validate_project_media({
            "assets": [],
        })

        self.assertEqual(index, {})
        self.assertEqual(errors, [])

    def test_valid_library(self):
        assets = [
            self.make_asset(mime, f"asset-{number}")
            for number, mime in enumerate(self.images)
        ]

        config = {"assets": assets}
        original = copy.deepcopy(config)

        index, errors = validate_project_media(config)

        self.assertEqual(errors, [])
        self.assertEqual(len(index), 3)
        self.assertEqual(config, original)

    def test_duplicate_asset_ids(self):
        asset = self.make_asset()

        index, errors = validate_project_media({
            "assets": [asset, copy.deepcopy(asset)],
        })

        self.assertEqual(index, {})
        self.assertTrue(
            any("Duplicate" in error for error in errors)
        )

    def test_invalid_library_structure(self):
        for value in (None, {}, "invalid", 123):
            with self.subTest(value=value):
                index, errors = validate_project_media({
                    "assets": value,
                })

                self.assertEqual(index, {})
                self.assertTrue(errors)

    def test_invalid_asset_not_indexed(self):
        asset = self.make_asset(width=65)

        index, errors = validate_project_media({
            "assets": [asset],
        })

        self.assertEqual(index, {})
        self.assertTrue(errors)

    def test_valid_reference(self):
        asset = self.make_asset()

        errors = validate_image_reference(
            {"assetId": asset["id"]},
            {asset["id"]: asset},
            "Image",
        )

        self.assertEqual(errors, [])

    def test_missing_reference(self):
        errors = validate_image_reference(
            {"assetId": "missing"},
            {},
            "Image",
        )

        self.assertTrue(errors)

    def test_conflicting_sources(self):
        asset = self.make_asset()

        errors = validate_image_reference(
            {
                "assetId": asset["id"],
                "src": asset["src"],
            },
            {asset["id"]: asset},
            "Image",
        )

        self.assertTrue(
            any("Conflicting" in error for error in errors)
        )

    def test_missing_source(self):
        errors = validate_image_reference(
            {},
            {},
            "Image",
        )

        self.assertTrue(errors)

    def test_legacy_direct_reference(self):
        errors = validate_image_reference(
            {"src": "images/example.png"},
            {},
            "Image",
        )

        self.assertEqual(errors, [])

    def test_legacy_embedded_decoder(self):
        for mime in self.images:
            with self.subTest(mime=mime):
                asset = self.make_asset(mime)

                validate_embedded(
                    asset["src"],
                    "image",
                )

    def test_audio_rejects_image_dimension_option(self):
        with self.assertRaisesRegex(
            ValueError,
            "Dimension verification requires an image",
        ):
            validate_embedded(
                "data:audio/wav;base64,AAAA",
                "audio",
                expected_dimensions=(64, 48),
            )


if __name__ == "__main__":
    unittest.main(verbosity=2)
