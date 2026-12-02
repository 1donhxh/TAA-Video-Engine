
"""Security tests for embedded SVG project assets."""

import base64
import unittest

from scripts.pipeline.svg_validator import (
    validate_svg,
    validate_embedded_svg,
)


PREFIX = "data:image/svg+xml;base64,"

VALID_SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" '
    'viewBox="0 0 100 80">'
    '<rect width="100" height="80" fill="#ffcc00"/>'
    '</svg>'
)


def encode_svg(source: str | bytes) -> tuple[str, int]:
    data = (
        source.encode("utf-8")
        if isinstance(source, str)
        else source
    )

    return (
        PREFIX + base64.b64encode(data).decode("ascii"),
        len(data),
    )


class TestEmbeddedSvg(unittest.TestCase):

    def setUp(self):
        self.source, self.size = encode_svg(VALID_SVG)

    def test_valid_embedded_svg(self):
        validate_embedded_svg(
            self.source, self.size, 100, 80
        )

    def test_incorrect_width(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                self.source, self.size, 101, 80
            )

    def test_incorrect_height(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                self.source, self.size, 100, 81
            )

    def test_incorrect_size(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                self.source, self.size + 1, 100, 80
            )

    def test_incorrect_mime(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                self.source.replace(
                    "image/svg+xml", "image/png"
                ),
                self.size,
                100,
                80,
            )

    def test_invalid_utf8(self):
        source, size = encode_svg(b"\xff\xfe\xff")

        with self.assertRaises(ValueError):
            validate_embedded_svg(
                source, size, 100, 80
            )

    def test_unsafe_embedded_svg(self):
        unsafe = VALID_SVG.replace(
            "</svg>",
            "<script/></svg>",
        )

        source, size = encode_svg(unsafe)

        with self.assertRaises(ValueError):
            validate_embedded_svg(
                source, size, 100, 80
            )

    def test_malformed_base64(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                PREFIX + "!!!!", 3, 100, 80
            )

    def test_empty_payload(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                PREFIX, 0, 100, 80
            )

    def test_oversized_payload(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                self.source,
                1024 * 1024 + 1,
                100,
                80,
            )

    def test_boolean_size(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                self.source, True, 100, 80
            )

    def test_non_integer_dimensions(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                self.source, self.size, 100.0, 80
            )

    def test_external_source(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                "https://example.com/graphic.svg",
                self.size,
                100,
                80,
            )

    def test_utf8_bom(self):
        source, size = encode_svg(
            b"\xef\xbb\xbf" + VALID_SVG.encode("utf-8")
        )

        validate_embedded_svg(
            source, size, 100, 80
        )

    def test_prefixed_namespace(self):
        source = (
            '<s:svg xmlns:s="http://www.w3.org/2000/svg" '
            'width="100" height="80"/>'
        )

        with self.assertRaises(ValueError):
            validate_svg(source)

    def test_namespace_redeclaration(self):
        source = VALID_SVG.replace(
            "<rect ",
            '<rect xmlns="http://www.w3.org/2000/svg" ',
        )

        with self.assertRaises(ValueError):
            validate_svg(source)

    def test_noncanonical_base64(self):
        with self.assertRaises(ValueError):
            validate_embedded_svg(
                PREFIX + "YR==", 1, 100, 80
            )

    def test_invalid_viewbox_number(self):
        source = VALID_SVG.replace(
            "0 0 100 80",
            "0 0 0x64 80",
        )

        with self.assertRaises(ValueError):
            validate_svg(source)


if __name__ == "__main__":
    unittest.main()
