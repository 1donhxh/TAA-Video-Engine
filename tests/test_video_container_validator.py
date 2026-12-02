
"""Security tests for bounded video container validation."""

import unittest

from scripts.pipeline.video_container_validator import (
    validate_video_container,
)


def mp4_header(
    major=b"isom",
    compatible=b"isommp42",
):

    payload = major + bytes(4) + compatible

    return (
        (len(payload) + 8).to_bytes(4, "big")
        + b"ftyp"
        + payload
    )


def ebml_element(identifier, payload):

    if len(payload) >= 127:
        raise ValueError("Test payload too large.")

    return (
        identifier
        + bytes([0x80 | len(payload)])
        + payload
    )


def ebml_header(payload):

    return ebml_element(
        b"\x1a\x45\xdf\xa3",
        payload,
    )


def document_type(value=b"webm"):

    return ebml_element(
        b"\x42\x82",
        value,
    )


class VideoContainerTests(unittest.TestCase):

    def test_valid_mp4(self):
        validate_video_container(
            mp4_header(),
            "video/mp4",
        )

    def test_valid_mp42(self):
        validate_video_container(
            mp4_header(b"mp42"),
            "video/mp4",
        )

    def test_extended_mp4_header(self):

        payload = b"isom" + bytes(4) + b"mp42"

        media = (
            bytes([0, 0, 0, 1])
            + b"ftyp"
            + (16 + len(payload)).to_bytes(8, "big")
            + payload
        )

        validate_video_container(
            media,
            "video/mp4",
        )

    def test_quicktime_major_brand(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                mp4_header(b"qt  "),
                "video/mp4",
            )

    def test_quicktime_compatible_brand(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                mp4_header(
                    b"isom",
                    b"isomqt  ",
                ),
                "video/mp4",
            )

    def test_unknown_mp4_brand(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                mp4_header(b"xxxx"),
                "video/mp4",
            )

    def test_truncated_mp4(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                mp4_header()[:-1],
                "video/mp4",
            )

    def test_zero_mp4_box_size(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                bytes(4) + mp4_header()[4:],
                "video/mp4",
            )

    def test_invalid_mp4_brand_alignment(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                mp4_header(compatible=b"abc"),
                "video/mp4",
            )

    def test_valid_webm(self):
        validate_video_container(
            ebml_header(document_type()),
            "video/webm",
        )

    def test_webm_with_other_header_element(self):

        payload = (
            ebml_element(b"\x42\x86", b"\x01")
            + document_type()
        )

        validate_video_container(
            ebml_header(payload),
            "video/webm",
        )

    def test_matroska_document_type(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                ebml_header(
                    document_type(b"matroska")
                ),
                "video/webm",
            )

    def test_missing_document_type(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                ebml_header(
                    ebml_element(
                        b"\x42\x86",
                        b"\x01",
                    )
                ),
                "video/webm",
            )

    def test_duplicate_document_type(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                ebml_header(
                    document_type()
                    + document_type()
                ),
                "video/webm",
            )

    def test_truncated_webm_header(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                ebml_header(document_type())[:-1],
                "video/webm",
            )

    def test_unknown_ebml_header_size(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                b"\x1a\x45\xdf\xa3\xff"
                + document_type(),
                "video/webm",
            )

    def test_invalid_ebml_integer(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                b"\x1a\x45\xdf\xa3\x00",
                "video/webm",
            )

    def test_fake_webm_marker(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                ebml_header(
                    ebml_element(
                        b"\x42\x86",
                        b"webm",
                    )
                ),
                "video/webm",
            )

    def test_unsupported_mime(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                mp4_header(),
                "video/quicktime",
            )

    def test_empty_media(self):
        with self.assertRaises(ValueError):
            validate_video_container(
                b"",
                "video/mp4",
            )


if __name__ == "__main__":
    unittest.main()
