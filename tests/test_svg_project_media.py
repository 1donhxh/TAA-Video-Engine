
"""Integration tests for reusable SVG project media."""

import base64
import unittest

from scripts.pipeline.project_media_validator import (
    validate_project_media,
    validate_image_reference,
)


VALID_SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" '
    'viewBox="0 0 100 80">'
    '<rect width="100" height="80" fill="#ffcc00"/>'
    '</svg>'
)


def make_asset(source=VALID_SVG, **changes):
    data = source.encode("utf-8")

    asset = {
        "id": "svg-test",
        "name": "Test SVG",
        "type": "svg",
        "mimeType": "image/svg+xml",
        "src": (
            "data:image/svg+xml;base64,"
            + base64.b64encode(data).decode("ascii")
        ),
        "sizeBytes": len(data),
        "width": 100,
        "height": 80,
        "createdAt": "2026-11-27T12:00:00Z",
    }

    asset.update(changes)
    return asset


class TestSvgProjectMedia(unittest.TestCase):

    def assert_rejected(self, asset):
        index, errors = validate_project_media({
            "assets": [asset],
        })

        self.assertTrue(errors)
        self.assertNotIn(asset["id"], index)

    def test_valid_svg(self):
        asset = make_asset()

        index, errors = validate_project_media({
            "assets": [asset],
        })

        self.assertEqual(errors, [])
        self.assertEqual(index[asset["id"]], asset)

    def test_multiple_svg_assets(self):
        first = make_asset()
        second = make_asset(id="svg-second")

        index, errors = validate_project_media({
            "assets": [first, second],
        })

        self.assertEqual(errors, [])
        self.assertEqual(len(index), 2)

    def test_duplicate_id(self):
        asset = make_asset()

        index, errors = validate_project_media({
            "assets": [asset, asset.copy()],
        })

        self.assertTrue(errors)
        self.assertEqual(index, {})

    def test_wrong_mime(self):
        self.assert_rejected(
            make_asset(mimeType="image/png")
        )

    def test_wrong_width(self):
        self.assert_rejected(make_asset(width=101))

    def test_wrong_height(self):
        self.assert_rejected(make_asset(height=81))

    def test_wrong_size(self):
        asset = make_asset()
        asset["sizeBytes"] += 1
        self.assert_rejected(asset)

    def test_oversized_svg(self):
        self.assert_rejected(
            make_asset(sizeBytes=1024 * 1024 + 1)
        )

    def test_invalid_creation_date(self):
        self.assert_rejected(
            make_asset(createdAt="invalid")
        )

    def test_invalid_name(self):
        self.assert_rejected(make_asset(name=" "))

    def test_unsafe_script(self):
        self.assert_rejected(
            make_asset(
                VALID_SVG.replace(
                    "</svg>",
                    "<script/></svg>",
                )
            )
        )

    def test_unsafe_event_handler(self):
        self.assert_rejected(
            make_asset(
                VALID_SVG.replace(
                    "<rect ",
                    '<rect onload="alert(1)" ',
                )
            )
        )

    def test_external_reference(self):
        self.assert_rejected(
            make_asset(
                VALID_SVG.replace(
                    "</svg>",
                    '<image href="https://example.com/a.png"/>'
                    "</svg>",
                )
            )
        )

    def test_video_still_unsupported(self):
        self.assert_rejected(
            make_asset(
                type="video",
                mimeType="video/mp4",
            )
        )

    def test_valid_svg_reference(self):
        asset = make_asset()

        index, errors = validate_project_media({
            "assets": [asset],
        })

        self.assertEqual(errors, [])

        self.assertEqual(
            validate_image_reference(
                {"assetId": asset["id"]},
                index,
                "Image",
            ),
            [],
        )

    def test_missing_svg_reference(self):
        errors = validate_image_reference(
            {"assetId": "missing"},
            {},
            "Image",
        )

        self.assertTrue(errors)

    def test_conflicting_sources(self):
        asset = make_asset()

        errors = validate_image_reference(
            {
                "assetId": asset["id"],
                "src": asset["src"],
            },
            {asset["id"]: asset},
            "Image",
        )

        self.assertTrue(errors)

    def test_invalid_svg_cannot_be_referenced(self):
        asset = make_asset(width=999)

        index, errors = validate_project_media({
            "assets": [asset],
        })

        self.assertTrue(errors)

        self.assertTrue(
            validate_image_reference(
                {"assetId": asset["id"]},
                index,
                "Image",
            )
        )


if __name__ == "__main__":
    unittest.main()
