
"""Restricted FFmpeg decoding for Studio video validation."""

import math
import re
import tempfile
if __package__:
    from .video_frame_validator import VideoFrameValidator
    from .bounded_subprocess import (
        BoundedProcessError,
        run_bounded_process,
    )
else:
    from video_frame_validator import VideoFrameValidator
    from bounded_subprocess import (
        BoundedProcessError,
        run_bounded_process,
    )

if __package__:
    from .quality_check import get_ffmpeg
    from .video_container_validator import (
        validate_video_container,
    )
    from .video_validator import (
        validate_video_bytes,
    )
else:
    from quality_check import get_ffmpeg
    from video_container_validator import (
        validate_video_container,
    )
    from video_validator import (
        validate_video_bytes,
    )


MAXIMUM_VIDEO_BYTES = 20 * 1024 * 1024
MAXIMUM_PIXELS = 16_777_216

DECODE_TIMEOUT_SECONDS = 60
MAXIMUM_VIDEO_FRAMES = 3600

MAXIMUM_PROGRESS_BYTES = 64 * 1024
# Two showinfo lines per frame, plus bounded stream headers and side data.
MAXIMUM_DIAGNOSTIC_BYTES = 2 * 1024 * 1024

DEMUXERS = {
    "video/mp4": "mov",
    "video/webm": "matroska",
}


def reject(message: str) -> None:
    raise ValueError(
        f"Invalid or unsupported video: {message}"
    )


def run_bounded_decode(command, stream):

    try:
        result = run_bounded_process(
            command,
            stream,
            timeout=DECODE_TIMEOUT_SECONDS,
            stdout_limit=MAXIMUM_PROGRESS_BYTES,
            stderr_limit=MAXIMUM_DIAGNOSTIC_BYTES,
        )
    except BoundedProcessError as error:
        reject(f"Video decoding failed: {error}")

    if result.returncode != 0:
        reject("Video decoding failed.")

    return result


FILTER_LINE = re.compile(r"^\[showinfo@taa @ (?:0x)?[a-fA-F0-9]+\] \[info\] (.*)$")
FRAME_LINE = re.compile(
    r"n:\s*(\d+)\s+pts:\s*(-?\d+)\s+pts_time:\S+\s+"
    r"duration:\s*\S+\s+duration_time:\S+\s+fmt:(\S+)\s+"
    r"cl:\S+\s+sar:(\S+)\s+s:(\d+)x(\d+)\s+"
)


def inspect_frame_report(report: bytes, expected: dict, decoded_count: int) -> None:
    policy = VideoFrameValidator(expected)
    time_base = None
    for line in report.decode("utf-8", errors="replace").splitlines():
        if not line.strip():
            continue
        entry = FILTER_LINE.fullmatch(line)
        if entry is None:
            if not re.match(r"^(?:\[[^\]\r\n]+ @ (?:0x)?[a-fA-F0-9]+\] )?\[info\](?: |$)", line):
                reject("Video decoder reported errors or unexpected diagnostics.")
            continue
        message = entry[1]
        if message.startswith("config in"):
            config = re.fullmatch(r"config in time_base: (\d+)/(\d+), frame_rate: \d+/\d+", message)
            if not config or time_base is not None:
                reject("Invalid or changed frame inspection configuration.")
            numerator, denominator = map(int, config.groups())
            if not numerator or not denominator:
                reject("Invalid frame inspection time base.")
            time_base = numerator, denominator
        elif message.startswith("n:"):
            frame = FRAME_LINE.match(message)
            if not frame or time_base is None or int(frame[1]) != policy.frame_count:
                reject("Incomplete or unordered frame inspection.")
            # pts_time is rounded for display. Use the integer PTS and filter time base.
            policy.inspect(width=int(frame[5]), height=int(frame[6]), pixel_format=frame[3],
                           sample_aspect_ratio=frame[4], timestamp=int(frame[2]) * time_base[0] / time_base[1])
    policy.finish(decoded_count)


def parse_decode_progress(report: str) -> dict:

    current = {}
    final = None

    for line in report.splitlines():

        key, separator, value = line.partition("=")

        if not separator:
            continue

        key = key.strip()
        value = value.strip()

        current[key] = value

        if key == "progress":

            if value == "end":
                final = current.copy()

            current.clear()

    if final is None:
        reject("Video decoding did not complete.")

    try:

        frame_count = int(
            final["frame"]
        )

        duration = int(
            final["out_time_us"]
        ) / 1_000_000

    except (
        KeyError,
        ValueError,
        OverflowError,
    ):

        reject("Invalid decoder completion metadata.")

    if frame_count <= 0:
        reject("No video frames were decoded.")

    if frame_count > MAXIMUM_VIDEO_FRAMES:
        reject("Decoded video frame limit exceeded.")

    if (
        not math.isfinite(duration)
        or duration <= 0
    ):
        reject("Invalid decoded video duration.")

    return {
        "frameCount": frame_count,
        "durationInSeconds": duration,
    }


def verify_decode_completeness(
    decoded: dict,
    expected: dict,
) -> None:

    expected_duration = expected[
        "durationInSeconds"
    ]

    expected_fps = expected["fps"]

    # Allow minor timestamp and container rounding
    # differences, but reject substantial truncation.
    tolerance = max(
        0.1,
        1.0 / expected_fps,
    )

    actual_duration = decoded[
        "durationInSeconds"
    ]

    if abs(
        actual_duration - expected_duration
    ) > tolerance:

        reject(
            "Decoded video duration does not match "
            "the declared duration."
        )

    actual_average_fps = (
        decoded["frameCount"] / actual_duration
    )

    if actual_average_fps > 60.5:

        reject(
            "Decoded video frame rate exceeds limits."
        )


def decode_verified_video(
    media: bytes,
    mime_type: str,
    expected: dict,
) -> None:

    if not isinstance(media, bytes):
        reject("Expected binary video data.")

    if not media:
        reject("Video file is empty.")

    if len(media) > MAXIMUM_VIDEO_BYTES:
        reject("Video exceeds the file size limit.")

    if mime_type not in DEMUXERS:
        reject("Unsupported video MIME type.")

    validate_video_container(
        media,
        mime_type,
    )



    command = [
        get_ffmpeg(),
        "-hide_banner",
        "-nostdin",
        "-loglevel", "repeat+level+info",
        "-noauto_conversion_filters",
        "-nostats",
        "-stats_period", "1",
        "-progress", "pipe:1",
        "-xerror",
        "-abort_on", "empty_output",
        "-filter_threads", "1",
        "-threads", "1",
        "-max_pixels", str(MAXIMUM_PIXELS),
        "-protocol_whitelist", "fd",
        "-f", DEMUXERS[mime_type],
    ]

    if mime_type == "video/mp4":

        command.extend([
            "-enable_drefs", "0",
            "-use_absolute_path", "0",
        ])

    command.extend([
        "-err_detect", "explode",
        "-noautorotate",
        "-i", "fd:",
        "-map", "0:v:0",
        "-an",
        "-sn",
        "-dn",
        "-vf", "showinfo@taa=checksum=0",
        "-noautoscale",
        "-threads", "1",
        "-fps_mode", "passthrough",
        "-frames:v", str(MAXIMUM_VIDEO_FRAMES + 1),
        "-f", "null",
        "-",
    ])

    with tempfile.TemporaryFile(
        mode="w+b"
    ) as stream:

        stream.write(media)
        stream.seek(0)

        report = run_bounded_decode(
            command,
            stream,
        )

    decoded = parse_decode_progress(report.stdout.decode("ascii", errors="replace"))
    inspect_frame_report(report.stderr, expected, decoded["frameCount"])

    verify_decode_completeness(
        decoded,
        expected,
    )


def validate_video_decode(
    media: bytes,
    mime_type: str,
) -> None:

    expected = validate_video_bytes(
        media,
        mime_type,
    )

    decode_verified_video(
        media,
        mime_type,
        expected,
    )
