
"""Validate reusable project media and image references."""

import base64
import math
from datetime import datetime
from typing import Any

if __package__:
    from .video_full_validator import validate_full_video
    from .embedded_media import validate_embedded
    from .svg_validator import validate_embedded_svg
else:
    from video_full_validator import validate_full_video
    from embedded_media import validate_embedded
    from svg_validator import validate_embedded_svg


MIB = 1024 * 1024

MAXIMUM_ASSETS = 100
MAXIMUM_IMAGE_BYTES = 5 * MIB
MAXIMUM_SVG_BYTES = MIB
MAXIMUM_PROJECT_BYTES = 30 * MIB
MAXIMUM_DIMENSION = 4096
MAXIMUM_PIXELS = 16_777_216
MAXIMUM_NAME_LENGTH = 120

SUPPORTED_MIME_TYPES = {
    "image/png",
    "image/jpeg",
    "image/webp",
}


def valid_string(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip())


def valid_integer(
    value: Any,
    minimum: int,
    maximum: int,
) -> bool:
    return (
        type(value) is int
        and minimum <= value <= maximum
    )


def validate_raster_asset(asset: dict) -> None:
    asset_id = asset.get("id")
    name = asset.get("name")
    mime = asset.get("mimeType")
    source = asset.get("src")
    size = asset.get("sizeBytes")
    width = asset.get("width")
    height = asset.get("height")
    created_at = asset.get("createdAt")

    if (
        not valid_string(asset_id)
        or asset_id != asset_id.strip()
    ):
        raise ValueError("Invalid media asset ID.")

    if (
        not valid_string(name)
        or len(name.strip().encode("utf-16-le")) // 2
        > MAXIMUM_NAME_LENGTH
    ):
        raise ValueError("Invalid media asset name.")

    if asset.get("type") != "image":
        raise ValueError(
            "Only raster project media is currently supported."
        )

    if (
        not isinstance(mime, str)
        or mime not in SUPPORTED_MIME_TYPES
    ):
        raise ValueError("Unsupported image format.")

    if not valid_integer(
        size, 1, MAXIMUM_IMAGE_BYTES
    ):
        raise ValueError("Invalid asset file size.")

    if (
        not valid_integer(width, 1, MAXIMUM_DIMENSION)
        or not valid_integer(height, 1, MAXIMUM_DIMENSION)
        or width * height > MAXIMUM_PIXELS
    ):
        raise ValueError("Invalid asset dimensions.")

    if not valid_string(created_at):
        raise ValueError("Invalid asset creation date.")

    try:
        datetime.fromisoformat(
            created_at.replace("Z", "+00:00")
        )
    except ValueError:
        raise ValueError(
            "Invalid asset creation date."
        ) from None

    prefix = f"data:{mime};base64,"

    if (
        not isinstance(source, str)
        or not source.startswith(prefix)
    ):
        raise ValueError("Invalid embedded asset source.")

    payload = source[len(prefix):]

    if len(payload) != 4 * ((size + 2) // 3):
        raise ValueError("Invalid asset encoding length.")

    try:
        decoded = base64.b64decode(
            payload,
            validate=True,
        )
    except ValueError:
        raise ValueError(
            "Invalid asset base64 encoding."
        ) from None

    if (
        len(decoded) != size
        or base64.b64encode(decoded).decode("ascii")
        != payload
    ):
        raise ValueError(
            "Asset size or encoding does not match its source."
        )

    if mime == "image/png":
        matches = decoded.startswith(
            b"\x89PNG\r\n\x1a\n"
        )
    elif mime == "image/jpeg":
        matches = decoded.startswith(
            b"\xff\xd8\xff"
        )
    else:
        matches = (
            len(decoded) >= 12
            and decoded[:4] == b"RIFF"
            and decoded[8:12] == b"WEBP"
        )

    if not matches:
        raise ValueError(
            "Image contents do not match the declared format."
        )

    # Reuse the existing restricted FFmpeg decoder.
    validate_embedded(
        source,
        "image",
        expected_dimensions=(width, height),
    )


def validate_svg_asset(asset: dict) -> None:
    asset_id = asset.get("id")
    name = asset.get("name")
    size = asset.get("sizeBytes")
    width = asset.get("width")
    height = asset.get("height")
    created_at = asset.get("createdAt")

    if (
        not valid_string(asset_id)
        or asset_id != asset_id.strip()
    ):
        raise ValueError("Invalid media asset ID.")

    if (
        not valid_string(name)
        or len(name.strip().encode("utf-16-le")) // 2
        > MAXIMUM_NAME_LENGTH
    ):
        raise ValueError("Invalid media asset name.")

    if (
        asset.get("type") != "svg"
        or asset.get("mimeType") != "image/svg+xml"
    ):
        raise ValueError("Invalid SVG media format.")

    if not valid_integer(size, 1, MAXIMUM_SVG_BYTES):
        raise ValueError("Invalid SVG file size.")

    if (
        not valid_integer(width, 1, MAXIMUM_DIMENSION)
        or not valid_integer(height, 1, MAXIMUM_DIMENSION)
        or width * height > MAXIMUM_PIXELS
    ):
        raise ValueError("Invalid SVG dimensions.")

    if not valid_string(created_at):
        raise ValueError("Invalid asset creation date.")

    try:
        datetime.fromisoformat(
            created_at.replace("Z", "+00:00")
        )
    except ValueError:
        raise ValueError(
            "Invalid asset creation date."
        ) from None

    validate_embedded_svg(
        asset.get("src"),
        size,
        width,
        height,
    )


def validate_video_asset(asset: dict) -> None:
    mime = asset.get("mimeType")
    size = asset["sizeBytes"]
    src = asset.get("src")
    name = asset.get("name")
    if not valid_string(name) or len(name.strip().encode("utf-16-le")) // 2 > MAXIMUM_NAME_LENGTH:
        raise ValueError("Invalid video asset name.")
    created = asset.get("createdAt")
    if not valid_string(created):
        raise ValueError("Invalid video asset creation date.")
    datetime.fromisoformat(created.replace("Z", "+00:00"))
    prefix = f"data:{mime};base64,"
    if mime not in ("video/webm", "video/mp4") or not isinstance(src, str) or not src.startswith(prefix):
        raise ValueError("Invalid video source.")
    if len(src) != len(prefix) + 4 * ((size + 2) // 3):
        raise ValueError("Invalid video length.")
    payload = src[len(prefix):]
    media = base64.b64decode(payload, validate=True)
    if len(media) != size or base64.b64encode(media).decode("ascii") != payload:
        raise ValueError("Invalid video encoding.")
    metadata = validate_full_video(media, mime)
    duration = asset.get("durationInSeconds")
    if (type(duration) not in (float, int) or not math.isfinite(duration)
            or abs(duration - metadata["durationInSeconds"]) > .001
            or any(type(asset.get(key)) is not int or asset[key] != metadata[key] for key in ("width", "height"))):
        raise ValueError("Video asset metadata differs from decoded media.")


def validate_project_media(
    config: dict,
) -> tuple[dict[str, dict], list[str]]:
    index: dict[str, dict] = {}
    errors: list[str] = []

    if "assets" not in config:
        return index, errors

    assets = config["assets"]

    if not isinstance(assets, list):
        return index, [
            "Project media must be an array."
        ]

    if len(assets) > MAXIMUM_ASSETS:
        return index, [
            "Project media asset limit exceeded."
        ]

    total_bytes = 0
    seen_ids: set[str] = set()
    candidates: list[dict] = []

    # Check aggregate limits before expensive decoding.
    for position, asset in enumerate(assets, start=1):
        label = f"Media asset {position}"

        if not isinstance(asset, dict):
            errors.append(
                f"{label}: Must be an object."
            )
            continue

        asset_id = asset.get("id")

        if (
            not valid_string(asset_id)
            or asset_id != asset_id.strip()
        ):
            errors.append(
                f"{label}: Invalid media asset ID."
            )
            continue

        if asset_id in seen_ids:
            errors.append(
                f"{label}: Duplicate media asset ID: {asset_id}."
            )
            continue

        seen_ids.add(asset_id)

        asset_type = asset.get("type")

        if asset_type not in ("image", "svg", "video"):
            errors.append(
                f"{label}: Unsupported project media type."
            )
            continue

        size = asset.get("sizeBytes")

        maximum_size = (
            MAXIMUM_SVG_BYTES
            if asset_type == "svg"
            else 20 * MIB if asset_type == "video" else MAXIMUM_IMAGE_BYTES
        )

        if not valid_integer(
            size, 1, maximum_size
        ):
            errors.append(
                f"{label}: Invalid asset file size."
            )
            continue

        total_bytes += size

        if total_bytes > MAXIMUM_PROJECT_BYTES:
            errors.append(
                "Project media storage limit exceeded."
            )
            return {}, errors

        candidates.append(asset)

    if errors:
        return {}, errors

    for asset in candidates:
        label = f"Media asset {asset['id']}"

        try:
            if asset.get("type") == "video":
                validate_video_asset(asset)
            elif asset.get("type") == "svg":
                validate_svg_asset(asset)
            else:
                validate_raster_asset(asset)
        except (
            OSError,
            ValueError,
            RuntimeError,
        ) as error:
            errors.append(
                f"{label}: {error}"
            )
            continue

        index[asset["id"]] = asset

    return index, errors


def validate_image_reference(
    element: dict,
    assets: dict[str, dict],
    label: str,
) -> list[str]:
    has_source = "src" in element
    has_asset = "assetId" in element

    if has_source and has_asset:
        return [
            f"{label}: Conflicting image sources."
        ]

    if not has_source and not has_asset:
        return [
            f"{label}: Image source is missing."
        ]

    if has_asset:
        asset_id = element["assetId"]

        if not valid_string(asset_id):
            return [
                f"{label}: Invalid media asset reference."
            ]

        asset = assets.get(asset_id)

        if asset is None:
            return [
                f"{label}: Referenced media asset not found: {asset_id}."
            ]

        if asset.get("type") not in ("image", "svg"):
            return [
                f"{label}: Referenced asset is not a supported visual asset."
            ]

        return []

    if not valid_string(element.get("src")):
        return [
            f"{label}: Image source is missing."
        ]

    return []
