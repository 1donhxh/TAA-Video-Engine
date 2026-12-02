
"""Restricted video decoding acceptance tests."""

from pathlib import Path
from time import perf_counter
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.pipeline.video_validator import (
    validate_video_bytes,
)

from scripts.pipeline.video_decode_validator import (
    validate_video_decode,
)

acceptance = ROOT / "out/video-acceptance"
security = ROOT / "out/video-security"

passed = 0

fixtures = [
    (acceptance / "h264.mp4", "video/mp4"),
    (acceptance / "vp8.webm", "video/webm"),
    (acceptance / "vp9.webm", "video/webm"),
    (security / "supported-audio.mp4", "video/mp4"),
]

for path, mime in fixtures:

    media = path.read_bytes()

    metadata = validate_video_bytes(media, mime)

    start = perf_counter()

    validate_video_decode(media, mime)

    elapsed = perf_counter() - start

    passed += 1

    print(
        f"PASS: {path.name} decoded in "
        f"{elapsed:.2f}s"
    )

    print(f"  Codec: {metadata['codec']}")


def expect_rejection(label, media, mime):

    global passed

    try:
        validate_video_decode(media, mime)

    except ValueError as error:

        passed += 1

        print(f"PASS: {label}")
        print(f"  {error}")

    else:

        raise AssertionError(
            f"{label} unexpectedly accepted."
        )


expect_rejection(
    "Empty video",
    b"",
    "video/mp4",
)

expect_rejection(
    "Invalid binary contents",
    b"invalid video data",
    "video/mp4",
)

expect_rejection(
    "Oversized video",
    bytes(20 * 1024 * 1024 + 1),
    "video/mp4",
)

expect_rejection(
    "QuickTime container",
    (security / "quicktime.mov").read_bytes(),
    "video/mp4",
)

expect_rejection(
    "Matroska container",
    (security / "matroska.mkv").read_bytes(),
    "video/webm",
)

expect_rejection(
    "Unsupported MIME",
    (acceptance / "h264.mp4").read_bytes(),
    "video/quicktime",
)

assert passed == 10

print(f"\nALL {passed} RESTRICTED DECODER CHECKS PASSED")

print("\nTRUNCATED VIDEO BASELINE")

for filename, mime in [
    ("truncated-h264.mp4", "video/mp4"),
    ("truncated-vp8.webm", "video/webm"),
    ("truncated-vp9.webm", "video/webm"),
]:

    media = (security / filename).read_bytes()

    try:
        validate_video_decode(media, mime)

    except ValueError as error:

        print(f"REJECTED: {filename}")
        print(f"  {error}")

    else:

        print(f"GAP: {filename} accepted")

print("\nDECODER BASELINE COMPLETE")
