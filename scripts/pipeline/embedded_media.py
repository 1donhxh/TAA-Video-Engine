"""Validate Studio data URLs before passing their original bytes to Remotion."""

import base64
import re
import subprocess
import tempfile

if __package__:
    from .quality_check import get_ffmpeg
else:
    from quality_check import get_ffmpeg


PROJECT_LIMIT = 128 * 1024 * 1024
FORMATS = {
    "image/png": "png_pipe",
    "image/jpeg": "jpeg_pipe",
    "image/webp": "webp_pipe",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/mp4": "mov",
    "audio/ogg": "ogg",
    "audio/aac": "aac",
    "audio/webm": "matroska",
}


def is_embedded(source: object) -> bool:
    return isinstance(source, str) and source[:5].lower() == "data:"


def validate_embedded(
    source: str,
    kind: str,
    *,
    expected_dimensions: tuple[int, int] | None = None,
) -> None:
    if expected_dimensions is not None and kind != "image":
        raise ValueError("Dimension verification requires an image.")

    header, separator, payload = source.partition(",")
    match = re.fullmatch(r"data:([a-z]+/[a-z0-9]+);base64", header)
    if not separator or not match:
        raise ValueError("Expected a base64 media data URL.")
    mime = match[1]
    if mime not in FORMATS or not mime.startswith(f"{kind}/"):
        raise ValueError(f"Unsupported embedded {kind} type.")

    limit = (5 if kind == "image" else 3) * 1024 * 1024
    if not payload or len(payload) > 4 * ((limit + 2) // 3):
        raise ValueError(f"Embedded {kind} is empty or exceeds the size limit.")
    try:
        media = base64.b64decode(payload, validate=True)
    except ValueError:
        raise ValueError("Invalid embedded media base64.") from None
    if not media or len(media) > limit or base64.b64encode(media).decode("ascii") != payload:
        raise ValueError("Invalid embedded media length or base64 padding.")

    # Use a private seekable input for containers such as M4A. Only the chosen
    # demuxer can open it. No user-supplied paths or network protocols are used.
    with tempfile.TemporaryFile() as stream:
        stream.write(media)
        stream.seek(0)
        mode = ["-map", "0:v:0", "-frames:v", "1"] if kind == "image" else ["-map", "0:a:0", "-t", "600"]
        verify_dimensions = expected_dimensions is not None

        if verify_dimensions:
            mode.extend(["-vf", "showinfo"])

        command = [
            get_ffmpeg(), "-nostdin", "-v",
            "info" if verify_dimensions else "error",
            "-xerror", "-abort_on", "empty_output", "-threads", "1",
            "-max_pixels", "16777216", "-protocol_whitelist", "fd",
            "-f", FORMATS[mime], "-i", "fd:", *mode, "-f", "null", "-",
        ]
        try:
            result = subprocess.run(
                command,
                stdin=stream,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE if verify_dimensions else subprocess.DEVNULL,
                timeout=20,
            )
        except subprocess.TimeoutExpired:
            raise ValueError("Embedded media decoding timed out.") from None
    if result.returncode:
        raise ValueError(f"Embedded {kind} could not be decoded as {mime}.")

    if expected_dimensions is not None:
        diagnostics = (result.stderr or b"").decode(
            "utf-8",
            errors="replace",
        )

        match = re.search(
            r"\[Parsed_showinfo_\d+[^\]]*\][^\r\n]*\bn:\s*\d+[^\r\n]*\bs:(\d+)x(\d+)\b",
            diagnostics,
        )

        if match is None:
            raise ValueError("Could not verify decoded image dimensions.")

        actual_width = int(match[1])
        actual_height = int(match[2])

        if (
            actual_width <= 0
            or actual_height <= 0
            or actual_width > 4096
            or actual_height > 4096
            or actual_width * actual_height > 16_777_216
        ):
            raise ValueError("Decoded image dimensions exceed supported limits.")

        if (actual_width, actual_height) != expected_dimensions:
            expected_width, expected_height = expected_dimensions

            raise ValueError(
                f"Declared image dimensions "
                f"{expected_width}x{expected_height} do not match "
                f"decoded dimensions {actual_width}x{actual_height}."
            )
