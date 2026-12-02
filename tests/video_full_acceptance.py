
"""Real-file acceptance for combined video validation."""

import sys

from pathlib import Path
from time import perf_counter
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.pipeline import video_full_validator
from scripts.pipeline import video_validator


ACCEPTANCE = ROOT / "out/video-acceptance"
SECURITY = ROOT / "out/video-security"

passed = 0


def accept(path, mime, codec, has_audio=False):

    global passed

    media = path.read_bytes()

    start = perf_counter()

    with patch.object(
        video_validator,
        "probe_video_bytes",
        wraps=video_validator.probe_video_bytes,
    ) as probe:

        metadata = video_full_validator.validate_full_video(
            media,
            mime,
        )

        assert probe.call_count == 1, (
            "Expected exactly one metadata inspection."
        )

    assert metadata["mimeType"] == mime
    assert metadata["codec"] == codec
    assert metadata["sizeBytes"] == len(media)
    assert metadata["hasAudio"] == has_audio
    assert metadata["pixelFormat"] == "yuv420p"
    assert 0 < metadata["width"] <= 4096
    assert 0 < metadata["height"] <= 4096
    assert 0 < metadata["fps"] <= 60
    assert 0 < metadata["durationInSeconds"] <= 60

    elapsed = perf_counter() - start

    passed += 1

    print(f"PASS: {path.name}")
    print(f"  Codec: {codec}")
    print(f"  Validation time: {elapsed:.2f}s")
    print("  Metadata inspections: 1")


def reject(label, media, mime):

    global passed

    try:

        video_full_validator.validate_full_video(
            media,
            mime,
        )

    except ValueError as error:

        passed += 1

        print(f"PASS: {label}")
        print(f"  {error}")

    else:

        raise AssertionError(
            f"{label} unexpectedly accepted."
        )


# Supported videos.

accept(
    ACCEPTANCE / "h264.mp4",
    "video/mp4",
    "h264",
)

accept(
    ACCEPTANCE / "vp8.webm",
    "video/webm",
    "vp8",
)

accept(
    ACCEPTANCE / "vp9.webm",
    "video/webm",
    "vp9",
)

accept(
    SECURITY / "supported-audio.mp4",
    "video/mp4",
    "h264",
    has_audio=True,
)


# Truncated videos must fail.

for filename, mime in [
    ("truncated-h264.mp4", "video/mp4"),
    ("truncated-vp8.webm", "video/webm"),
    ("truncated-vp9.webm", "video/webm"),
]:

    reject(
        filename,
        (SECURITY / filename).read_bytes(),
        mime,
    )


# Unsupported containers and codecs.

for filename, mime in [
    ("quicktime.mov", "video/mp4"),
    ("matroska.mkv", "video/webm"),
    ("hevc.mp4", "video/mp4"),
    ("mpeg4.mp4", "video/mp4"),
    ("av1.webm", "video/webm"),
]:

    reject(
        filename,
        (SECURITY / filename).read_bytes(),
        mime,
    )


# Unsupported video properties.

for filename in [
    "high-fps.mp4",
    "10-bit.mp4",
    "non-square.mp4",
    "rotated.mp4",
    "too-long.mp4",
    "multiple-video.mp4",
]:

    reject(
        filename,
        (SECURITY / filename).read_bytes(),
        "video/mp4",
    )


# Invalid input.

reject(
    "Empty video",
    b"",
    "video/mp4",
)

reject(
    "Invalid binary contents",
    b"invalid video data",
    "video/mp4",
)

reject(
    "Oversized video",
    bytes(20 * 1024 * 1024 + 1),
    "video/mp4",
)

reject(
    "Unsupported MIME",
    (ACCEPTANCE / "h264.mp4").read_bytes(),
    "video/quicktime",
)

reject(
    "MP4 disguised as WebM",
    (ACCEPTANCE / "h264.mp4").read_bytes(),
    "video/webm",
)

reject(
    "WebM disguised as MP4",
    (ACCEPTANCE / "vp8.webm").read_bytes(),
    "video/mp4",
)


# Recovery after rejected videos.

accept(
    ACCEPTANCE / "h264.mp4",
    "video/mp4",
    "h264",
)

assert passed == 25, (
    f"Expected 25 checks, received {passed}."
)

print(
    f"\nALL {passed} COMBINED VIDEO "
    "ACCEPTANCE CHECKS PASSED"
)
