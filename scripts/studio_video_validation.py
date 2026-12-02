
"""Command-line bridge for Studio video validation."""

import json
import sys

from pipeline.video_validator import (
    MAXIMUM_VIDEO_BYTES,
    SUPPORTED_FORMATS,
)
from pipeline.video_full_validator import validate_full_video


def respond(payload: dict) -> None:

    print(
        json.dumps(
            payload,
            ensure_ascii=True,
            allow_nan=False,
        ),
        flush=True,
    )


def main() -> int:

    if len(sys.argv) != 2:
        respond({
            "ok": False,
            "error": "Expected a video MIME type.",
        })
        return 1

    mime_type = sys.argv[1]

    if mime_type not in SUPPORTED_FORMATS:
        respond({
            "ok": False,
            "error": "Only MP4 and WebM are supported.",
        })
        return 1

    try:
        if sys.platform == "win32":
            from pipeline.windows_media_job import own_media_process_tree
            own_media_process_tree()

        media = sys.stdin.buffer.read(
            MAXIMUM_VIDEO_BYTES + 1
        )

        if not media:
            raise ValueError("Video file is empty.")

        if len(media) > MAXIMUM_VIDEO_BYTES:
            raise ValueError(
                "Video exceeds the 20 MiB file size limit."
            )

        metadata = validate_full_video(
            media,
            mime_type,
        )

        respond({
            "ok": True,
            "metadata": metadata,
        })

        return 0

    except ValueError as error:

        respond({
            "ok": False,
            "error": str(error),
        })

        return 1

    except (OSError, RuntimeError) as error:

        print(
            f"Video validation infrastructure: {error}",
            file=sys.stderr,
            flush=True,
        )

        respond({
            "ok": False,
            "error": (
                "Video validation is unavailable. "
                "Check FFmpeg, FFprobe and the Studio terminal."
            ),
        })

        return 2


if __name__ == "__main__":
    raise SystemExit(main())
