
import argparse
import json
import math
import shutil
import subprocess

from fractions import Fraction
from pathlib import Path
from typing import Any


def get_ffprobe() -> str:

    executable = shutil.which("ffprobe")

    if not executable:
        raise RuntimeError(
            "FFprobe was not found in PATH."
        )

    return executable


def get_ffmpeg() -> str:

    executable = shutil.which("ffmpeg")

    if not executable:
        raise RuntimeError(
            "FFmpeg was not found in PATH."
        )

    return executable


def parse_number(value: Any) -> float:

    try:
        number = float(value)

        return number if math.isfinite(number) else 0.0

    except (TypeError, ValueError, OverflowError):
        return 0.0


def parse_frame_rate(value: Any) -> float:

    try:
        return parse_number(Fraction(str(value)))

    except (ValueError, ZeroDivisionError):
        return 0.0


def probe_video(
    video_path: str | Path,
) -> dict:

    video_path = Path(video_path).resolve()

    if not video_path.is_file():
        raise FileNotFoundError(
            f"Video not found: {video_path}"
        )

    if video_path.stat().st_size == 0:
        raise ValueError("Video file is empty.")

    command = [
        get_ffprobe(),
        "-v", "error",
        "-show_format",
        "-show_streams",
        "-of", "json",
        str(video_path),
    ]

    result = subprocess.run(
        command,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=60,
    )

    if result.returncode != 0:
        raise RuntimeError(
            f"FFprobe failed: {result.stderr.strip()}"
        )

    return json.loads(result.stdout)


def inspect_video(
    video_path: str | Path,
) -> dict:

    video_path = Path(video_path).resolve()

    probe = probe_video(video_path)

    streams = probe.get("streams", [])
    format_info = probe.get("format", {})

    video_streams = [
        stream
        for stream in streams
        if stream.get("codec_type") == "video"
        and not stream.get(
            "disposition", {}
        ).get("attached_pic", 0)
    ]

    audio_streams = [
        stream
        for stream in streams
        if stream.get("codec_type") == "audio"
    ]

    video = (
        video_streams[0]
        if video_streams else {}
    )

    audio = (
        audio_streams[0]
        if audio_streams else {}
    )

    width = int(video.get("width", 0))
    height = int(video.get("height", 0))

    fps = parse_frame_rate(
        video.get("avg_frame_rate")
    )

    if fps <= 0:
        fps = parse_frame_rate(
            video.get("r_frame_rate")
        )

    duration = parse_number(
        format_info.get("duration")
    )

    if duration <= 0:
        duration = parse_number(
            video.get("duration")
        )

    aspect_ratio = None

    if width > 0 and height > 0:

        divisor = math.gcd(width, height)

        aspect_ratio = (
            f"{width // divisor}:"
            f"{height // divisor}"
        )

    size_bytes = video_path.stat().st_size

    return {
        "file": str(video_path),
        "filename": video_path.name,
        "format": format_info.get("format_name"),
        "durationSeconds": round(duration, 3),
        "sizeBytes": size_bytes,
        "sizeMB": round(
            size_bytes / (1024 * 1024), 2
        ),
        "bitrate": int(
            parse_number(
                format_info.get("bit_rate")
            )
        ),
        "video": {
            "present": bool(video_streams),
            "streamCount": len(video_streams),
            "codec": video.get("codec_name"),
            "width": width,
            "height": height,
            "aspectRatio": aspect_ratio,
            "fps": round(fps, 3),
            "pixelFormat": video.get("pix_fmt"),
            "frameCount": int(
                parse_number(
                    video.get("nb_frames")
                )
            ),
        },
        "audio": {
            "present": bool(audio_streams),
            "streamCount": len(audio_streams),
            "codec": audio.get("codec_name"),
            "sampleRate": int(
                parse_number(
                    audio.get("sample_rate")
                )
            ),
            "channels": int(
                audio.get("channels", 0)
            ),
            "durationSeconds": round(
                parse_number(
                    audio.get("duration")
                ),
                3,
            ),
        },
    }


def check_media_integrity(
    video_path: str | Path,
) -> dict:

    video_path = Path(video_path).resolve()

    command = [
        get_ffmpeg(),
        "-hide_banner",
        "-nostdin",
        "-v", "error",
        "-xerror",
        "-i", str(video_path),
        "-map", "0:v:0",
        "-map", "0:a?",
        "-f", "null",
        "-",
    ]

    result = subprocess.run(
        command,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=300,
    )

    return {
        "passed": (
            result.returncode == 0
            and not result.stderr.strip()
        ),
        "exitCode": result.returncode,
        "errors": result.stderr.strip(),
    }


def main() -> None:

    parser = argparse.ArgumentParser(
        description="The Animated Answer Media Inspector"
    )

    parser.add_argument(
        "video",
        help="Path to an exported MP4 file.",
    )

    parser.add_argument(
        "--integrity",
        action="store_true",
        help="Perform full media decoding.",
    )

    args = parser.parse_args()

    try:

        report = inspect_video(args.video)

        if args.integrity:

            report["integrity"] = (
                check_media_integrity(args.video)
            )

        print(
            json.dumps(
                report,
                indent=2,
                ensure_ascii=False,
            )
        )

        if not report["video"]["present"]:
            raise SystemExit(1)

        if args.integrity:

            if not report["integrity"]["passed"]:
                raise SystemExit(1)

    except (
        OSError,
        ValueError,
        RuntimeError,
        subprocess.TimeoutExpired,
    ) as error:

        print(f"\nINSPECTION FAILED: {error}")

        raise SystemExit(1)


if __name__ == "__main__":
    main()
