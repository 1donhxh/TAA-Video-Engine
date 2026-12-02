
"""Bounded container header validation for Studio video assets."""

MAXIMUM_HEADER_BYTES = 64 * 1024

MP4_MAJOR_BRANDS = {
    b"isom",
    b"iso2",
    b"iso3",
    b"iso4",
    b"iso5",
    b"iso6",
    b"mp41",
    b"mp42",
    b"avc1",
    b"M4V ",
}

EBML_HEADER_ID = 0x1A45DFA3
EBML_DOC_TYPE_ID = 0x4282


def reject(message: str) -> None:
    raise ValueError(
        f"Invalid or unsupported video container: {message}"
    )


def validate_mp4_container(media: bytes) -> None:

    if len(media) < 16:
        reject("Incomplete MP4 header.")

    if media[4:8] != b"ftyp":
        reject("Missing MP4 file type box.")

    box_size = int.from_bytes(
        media[:4],
        "big",
    )

    header_size = 8

    if box_size == 1:

        if len(media) < 24:
            reject("Incomplete extended MP4 header.")

        box_size = int.from_bytes(
            media[8:16],
            "big",
        )

        header_size = 16

    if (
        box_size < header_size + 8
        or box_size > len(media)
        or box_size > MAXIMUM_HEADER_BYTES
        or (box_size - header_size - 8) % 4 != 0
    ):
        reject("Invalid MP4 file type box size.")

    major_brand = media[
        header_size:header_size + 4
    ]

    if major_brand not in MP4_MAJOR_BRANDS:
        reject("Unsupported MP4 major brand.")

    compatible_brands = {
        media[offset:offset + 4]
        for offset in range(
            header_size + 8,
            box_size,
            4,
        )
    }

    if b"qt  " in compatible_brands:
        reject("QuickTime compatibility is unsupported.")


def read_ebml_vint(
    media: bytes,
    offset: int,
    end: int,
    *,
    identifier: bool,
) -> tuple[int, int]:

    if offset >= end:
        reject("Incomplete EBML header.")

    first = media[offset]

    if first == 0:
        reject("Invalid EBML variable-length integer.")

    marker = 0x80
    length = 1

    while not first & marker:
        marker >>= 1
        length += 1

    maximum_length = 4 if identifier else 8

    if (
        length > maximum_length
        or offset + length > end
    ):
        reject("Invalid EBML integer length.")

    value = int.from_bytes(
        media[offset:offset + length],
        "big",
    )

    if not identifier:

        mask = (1 << (7 * length)) - 1
        value &= mask

        if value == mask:
            reject("Unknown EBML element size.")

    return value, offset + length


def validate_webm_container(media: bytes) -> None:

    end = min(
        len(media),
        MAXIMUM_HEADER_BYTES,
    )

    identifier, offset = read_ebml_vint(
        media,
        0,
        end,
        identifier=True,
    )

    if identifier != EBML_HEADER_ID:
        reject("Missing EBML header.")

    header_size, offset = read_ebml_vint(
        media,
        offset,
        end,
        identifier=False,
    )

    header_end = offset + header_size

    if (
        header_size <= 0
        or header_end > end
    ):
        reject("Invalid EBML header size.")

    document_type = None

    while offset < header_end:

        element_id, offset = read_ebml_vint(
            media,
            offset,
            header_end,
            identifier=True,
        )

        element_size, offset = read_ebml_vint(
            media,
            offset,
            header_end,
            identifier=False,
        )

        element_end = offset + element_size

        if element_end > header_end:
            reject("EBML element exceeds header bounds.")

        if element_id == EBML_DOC_TYPE_ID:

            if document_type is not None:
                reject("Duplicate EBML document type.")

            if element_size != 4:
                reject("Only WebM document type is supported.")

            document_type = media[
                offset:element_end
            ]

        offset = element_end

    if document_type != b"webm":
        reject("Only WebM document type is supported.")


def validate_video_container(
    media: bytes,
    mime_type: str,
) -> None:

    if not isinstance(media, bytes):
        reject("Expected binary video data.")

    if mime_type == "video/mp4":
        validate_mp4_container(media)

    elif mime_type == "video/webm":
        validate_webm_container(media)

    else:
        reject("Unsupported video MIME type.")
