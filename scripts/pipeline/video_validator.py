
"""Restricted metadata validation for reusable video assets."""

import json
import math
if __package__:
    from .bounded_subprocess import (
        BoundedProcessError,
        run_bounded_process,
    )
else:
    from bounded_subprocess import (
        BoundedProcessError,
        run_bounded_process,
    )
import tempfile

from fractions import Fraction

if __package__:
    from .quality_check import get_ffprobe
    from .video_container_validator import validate_video_container
else:
    from quality_check import get_ffprobe
    from video_container_validator import validate_video_container


MAXIMUM_VIDEO_BYTES = 20 * 1024 * 1024
MAXIMUM_DIMENSION = 4096
MAXIMUM_PIXELS = 16_777_216
MAXIMUM_DURATION = 60
MAXIMUM_FPS = 60
PROBE_TIMEOUT = 15

SUPPORTED_FORMATS = {
    "video/mp4": {
        "demuxer": "mov",
        "codecs": {"h264"},
        "audio_codecs": {"aac"},
    },
    "video/webm": {
        "demuxer": "matroska",
        "codecs": {"vp8", "vp9"},
        "audio_codecs": {"opus", "vorbis"},
    },
}


def reject(message: str) -> None:
    raise ValueError(
        f"Invalid or unsupported video: {message}"
    )


def validate_signature(
    media: bytes,
    mime_type: str,
) -> None:

    if mime_type not in SUPPORTED_FORMATS:
        reject("Only MP4 and WebM are supported.")

    if not isinstance(media, bytes):
        reject("Expected video bytes.")

    if not media or len(media) > MAXIMUM_VIDEO_BYTES:
        reject("Video is empty or exceeds 20 MiB.")

    if len(media) < 12:
        reject("Incomplete video header.")

    if mime_type == "video/mp4":
        if media[4:8] != b"ftyp":
            reject("Invalid MP4 signature.")
    else:
        if media[:4] != b"\x1a\x45\xdf\xa3":
            reject("Invalid WebM signature.")


def positive_number(value: object) -> float:

    try:
        number = float(value)
    except (TypeError, ValueError, OverflowError):
        return 0.0

    if not math.isfinite(number) or number <= 0:
        return 0.0

    return number


def parse_rate(value: object) -> float:

    try:
        return positive_number(
            Fraction(str(value))
        )
    except (
        ValueError,
        ZeroDivisionError,
        OverflowError,
    ):
        return 0.0


def optional_duration(fields: dict) -> float:
    value = fields.get("duration")
    if value is None or value == "N/A":
        return 0.0
    duration = positive_number(value)
    if isinstance(value, bool) or not 0 < duration <= MAXIMUM_DURATION:
        reject("Invalid or excessive media duration.")
    return duration


def probe_video_bytes(
    media: bytes,
    mime_type: str,
) -> dict:

    validate_signature(media, mime_type)
    validate_video_container(media, mime_type)

    demuxer = SUPPORTED_FORMATS[mime_type]["demuxer"]

    command = [
        get_ffprobe(),
        "-hide_banner",
        "-v", "error",
        "-threads", "1",
        "-max_pixels", str(MAXIMUM_PIXELS),
        "-protocol_whitelist", "fd",
        "-f", demuxer,
    ]

    if mime_type == "video/mp4":
        command.extend([
            "-enable_drefs", "0",
            "-use_absolute_path", "0",
        ])

    command.extend([
        "-show_streams",
        "-show_format",
        "-of", "json",
        "-i", "fd:",
    ])

    with tempfile.TemporaryFile() as stream:

        stream.write(media)
        stream.seek(0)

        try:
            result = run_bounded_process(
                command,
                stream,
                timeout=PROBE_TIMEOUT,
                stdout_limit=1024 * 1024,
                stderr_limit=64 * 1024,
            )
        except BoundedProcessError as error:
            reject(f"Video inspection failed: {error}")

    if result.returncode != 0 or result.stderr.strip():
        reject("FFprobe could not inspect the video.")

    if len(result.stdout) > 1024 * 1024:
        reject("Video metadata is excessively large.")

    try:
        report = json.loads(result.stdout)
    except (ValueError, UnicodeError):
        reject("Invalid FFprobe metadata.")

    if not isinstance(report, dict):
        reject("Unexpected FFprobe response.")

    return report


def validate_probe_report(
    report: dict,
    mime_type: str,
    size_bytes: int,
) -> dict:

    if mime_type not in SUPPORTED_FORMATS:
        reject("Unsupported video format.")

    policy = SUPPORTED_FORMATS[mime_type]

    if not isinstance(report, dict):
        reject("Unexpected probe report.")
    streams = report.get("streams")
    format_info = report.get("format")

    if (
        not isinstance(streams, list)
        or not isinstance(format_info, dict)
        or any(
            not isinstance(stream, dict)
            for stream in streams
        )
    ):
        reject("Missing video stream metadata.")

    names = format_info.get("format_name")
    if not isinstance(names, str) or policy["demuxer"] not in names.split(","):
        reject("Container and probe format differ.")

    video_streams = [
        stream for stream in streams
        if stream.get("codec_type") == "video"
    ]

    audio_streams = [
        stream for stream in streams
        if stream.get("codec_type") == "audio"
    ]

    if len(video_streams) != 1:
        reject("Exactly one video stream is required.")

    if len(audio_streams) > 1:
        reject("Multiple audio streams are unsupported.")

    if len(streams) != (
        len(video_streams) + len(audio_streams)
    ):
        reject("Unsupported additional media streams.")

    video = video_streams[0]

    disposition = video.get("disposition", {})
    if not isinstance(disposition, dict) or disposition.get("attached_pic"):
        reject("Attached pictures are unsupported.")

    codec = video.get("codec_name")

    if not isinstance(codec, str) or codec not in policy["codecs"]:
        reject(f"Unsupported video codec: {codec}.")

    if audio_streams:
        audio_codec = audio_streams[0].get("codec_name")

        if not isinstance(audio_codec, str) or audio_codec not in policy["audio_codecs"]:
            reject(
                f"Unsupported audio codec: {audio_codec}."
            )

    width = video.get("width")
    height = video.get("height")

    if (
        type(width) is not int
        or type(height) is not int
        or not 1 <= width <= MAXIMUM_DIMENSION
        or not 1 <= height <= MAXIMUM_DIMENSION
        or width * height > MAXIMUM_PIXELS
    ):
        reject("Video dimensions exceed supported limits.")

    if video.get("pix_fmt") != "yuv420p":
        reject("Only 8-bit YUV 4:2:0 is supported.")

    if video.get("sample_aspect_ratio") != "1:1":
        reject("Only square-pixel video is supported.")

    rotation_values = []

    tags = video.get("tags", {})
    if not isinstance(tags, dict):
        reject("Invalid video tags.")

    if "rotate" in tags:
        rotation_values.append(tags["rotate"])

    side_data_list = video.get("side_data_list", [])
    if not isinstance(side_data_list, list):
        reject("Invalid side data.")
    for side_data in side_data_list:
        if not isinstance(side_data, dict):
            reject("Invalid side data.")
        if side_data.get("side_data_type") == "Display Matrix" or "displaymatrix" in side_data:
            matrix = side_data.get("displaymatrix")
            identity = [["65536", "0", "0"], ["0", "65536", "0"], ["0", "0", "1073741824"]]
            if not isinstance(matrix, str) or [
                line.partition(":")[2].split() for line in matrix.strip().splitlines()
            ] != identity:
                reject("Unsupported video display matrix.")
        if "rotation" in side_data:
            rotation_values.append(
                side_data["rotation"]
            )

    for rotation in rotation_values:
        try:
            angle = float(rotation)
        except (TypeError, ValueError, OverflowError):
            reject("Invalid rotation metadata.")

        if not math.isfinite(angle) or angle != 0:
            reject("Rotated video is unsupported.")

    average_fps = parse_rate(
        video.get("avg_frame_rate")
    )

    nominal_fps = parse_rate(
        video.get("r_frame_rate")
    )

    fps = average_fps or nominal_fps

    if (
        fps <= 0
        or max(average_fps, nominal_fps) > MAXIMUM_FPS
    ):
        reject("Video frame rate exceeds supported limits.")

    container_duration = optional_duration(format_info)
    stream_duration = optional_duration(video)
    if audio_streams:
        audio_duration = optional_duration(audio_streams[0])
        if stream_duration and audio_duration > stream_duration + max(.1, 1 / fps):
            reject("Audio extends beyond the video duration.")

    duration = container_duration or stream_duration

    if (
        duration <= 0
        or max(
            container_duration,
            stream_duration,
        ) > MAXIMUM_DURATION
    ):
        reject("Video duration exceeds supported limits.")

    return {
        "mimeType": mime_type,
        "codec": codec,
        "width": width,
        "height": height,
        "durationInSeconds": duration,
        "fps": fps,
        "sizeBytes": size_bytes,
        "hasAudio": bool(audio_streams),
        "pixelFormat": video["pix_fmt"],
    }


def validate_video_bytes(
    media: bytes,
    mime_type: str,
) -> dict:

    report = probe_video_bytes(
        media,
        mime_type,
    )

    return validate_probe_report(
        report,
        mime_type,
        len(media),
    )
