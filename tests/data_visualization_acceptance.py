"""Render and independently verify Studio data visualization elements."""

import argparse
import json
import subprocess
from pathlib import Path
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]

FPS = 24
WIDTH = 360
HEIGHT = 640
DURATION = 2
FRAME_COUNT = FPS * DURATION

NAVY = (16, 24, 39)
YELLOW = (251, 195, 46)
GREEN = (34, 197, 94)
TRACK = (148, 163, 184)


def command(*args):
    return subprocess.check_output(args)


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def layer(element_id, kind, x, y, **properties):
    return {
        "id": element_id,
        "type": kind,
        "position": {"x": x, "y": y},
        **properties,
    }


def make_project(folder):
    project = {
        "id": "studio-data-visualization-acceptance",
        "title": "Data Visualization Acceptance",
        "version": "1.0.0",
        "settings": {
            "fps": FPS,
            "width": WIDTH,
            "height": HEIGHT,
            "background": {
                "type": "solid",
                "color": "#204C45",
            },
            "captions": {"enabled": False},
            "audio": {
                "narration": {"enabled": False},
                "music": {"enabled": False},
                "soundEffects": {"enabled": False},
            },
        },
        "scenes": [
            {
                "id": "data-scene",
                "name": "Data Visualization",
                "durationInSeconds": DURATION,
                "timingMode": "fixed",
                "elements": [
                    layer(
                        "acceptance-pie",
                        "pie-chart",
                        50,
                        22.65625,
                        width=280,
                        height=240,
                        data=[
                            {
                                "label": "A",
                                "value": 50,
                                "color": "#FBC32E",
                            },
                            {
                                "label": "B",
                                "value": 50,
                                "color": "#22C55E",
                            },
                        ],
                        innerRadius=0.5,
                        backgroundColor="#101827",
                        showLabels=False,
                        showLegend=False,
                        showPercentages=False,
                        start=0,
                        duration=24,
                    ),
                    layer(
                        "acceptance-line",
                        "line-chart",
                        50,
                        60.15625,
                        width=280,
                        height=180,
                        data=[
                            {"label": "Low", "value": -100},
                            {"label": "Zero", "value": 0},
                            {"label": "High", "value": 100},
                        ],
                        color="#FBC32E",
                        backgroundColor="#101827",
                        strokeWidth=16,
                        showPoints=True,
                        showGrid=False,
                        showLabels=False,
                        showValues=False,
                        start=0,
                        duration=24,
                    ),
                    layer(
                        "acceptance-progress",
                        "progress-bar",
                        50,
                        87.5,
                        width=280,
                        height=30,
                        value=75,
                        color="#FBC32E",
                        trackColor="#94A3B8",
                        borderRadius=0,
                        showValue=False,
                        start=0,
                        duration=24,
                        **{"from": 0},
                    ),
                ],
            },
        ],
    }

    path = folder / "data-visualization-project.json"

    path.write_text(
        json.dumps(project, indent=2),
        encoding="utf-8",
    )

    return path


def verify(video):
    probe = json.loads(
        command(
            "ffprobe",
            "-v", "error",
            "-count_frames",
            "-show_streams",
            "-show_format",
            "-of", "json",
            str(video),
        )
    )

    streams = {
        stream["codec_type"]: stream
        for stream in probe["streams"]
    }

    visual = streams["video"]

    require(
        visual["codec_name"] == "h264",
        "Expected H.264 video.",
    )

    require(
        (
            visual["width"],
            visual["height"],
            visual["avg_frame_rate"],
            int(visual["nb_read_frames"]),
        ) == (WIDTH, HEIGHT, "24/1", FRAME_COUNT),
        "Incorrect video dimensions, FPS or frame count.",
    )

    require(
        abs(
            float(probe["format"]["duration"]) - DURATION
        ) < 0.05,
        "Incorrect video duration.",
    )

    require(
        "audio" not in streams,
        "Unexpected audio stream in silent fixture.",
    )

    command(
        "ffmpeg",
        "-v", "error",
        "-xerror",
        "-i", str(video),
        "-f", "null",
        "-",
    )

    frames = (0, 8, 24, 40)

    select = "+".join(
        f"eq(n\\,{frame})"
        for frame in frames
    )

    raw = command(
        "ffmpeg",
        "-v", "error",
        "-i", str(video),
        "-an",
        "-vf", f"select={select}",
        "-fps_mode", "passthrough",
        "-f", "rawvideo",
        "-pix_fmt", "rgb24",
        "-",
    )

    frame_size = WIDTH * HEIGHT * 3

    require(
        len(raw) == len(frames) * frame_size,
        "Missing decoded frames.",
    )

    def pixel(frame, x, y):
        offset = (
            frames.index(frame) * frame_size
            + (y * WIDTH + x) * 3
        )

        return tuple(raw[offset:offset + 3])

    def near(frame, x, y, color, limit=45):
        actual = pixel(frame, x, y)

        return sum(
            abs(a - b)
            for a, b in zip(actual, color)
        ) < limit

    def check(frame, x, y, color, label):
        require(
            near(frame, x, y, color),
            (
                f"{label}: frame={frame}, "
                f"position=({x}, {y}), "
                f"expected={color}, "
                f"actual={pixel(frame, x, y)}"
            ),
        )

    # Pie chart: initial state, both segments and cutout.

    check(0, 255, 145, NAVY, "Initial pie state")

    check(24, 255, 145, YELLOW, "Yellow pie segment")

    check(24, 105, 145, GREEN, "Green pie segment")

    check(24, 180, 145, NAVY, "Doughnut cutout")

    check(40, 255, 145, YELLOW, "Persistent pie segment")

    print("PASS: pie chart segments and doughnut cutout.")

    # Line chart: negative, zero and positive values.
    # SVG coordinates mapped into the rendered 280x180 area.

    check(0, 296, 315, NAVY, "Initial line state")

    check(24, 80, 460, YELLOW, "Negative line point")

    check(24, 188, 388, YELLOW, "Zero line point")

    check(24, 296, 315, YELLOW, "Positive line point")

    check(24, 134, 424, YELLOW, "Connecting line segment")

    check(40, 296, 315, YELLOW, "Persistent line point")

    print("PASS: line chart points and connecting segment.")

    # Progress bar: 0% initially, partial fill and 75% target.

    check(0, 60, 560, TRACK, "Initial progress track")

    check(8, 60, 560, YELLOW, "Animated progress fill")

    check(8, 230, 560, TRACK, "Partial progress track")

    check(24, 230, 560, YELLOW, "Final progress fill")

    check(24, 280, 560, TRACK, "Unfilled progress track")

    check(40, 230, 560, YELLOW, "Persistent progress fill")

    print("PASS: progress animation and final fill.")

    print(
        json.dumps(
            {
                "result": "PASS",
                "video": "H.264",
                "width": WIDTH,
                "height": HEIGHT,
                "fps": FPS,
                "frames": FRAME_COUNT,
                "duration": DURATION,
                "audio": None,
                "pixel_checks": 17,
            },
            indent=2,
        )
    )


def main():
    parser = argparse.ArgumentParser(
        description=__doc__
    )

    parser.add_argument(
        "--base-url",
        default="http://127.0.0.1:5174",
    )

    parser.add_argument(
        "--output",
        type=Path,
        default=ROOT / "out" / "data-visualization-acceptance",
    )

    mode = parser.add_mutually_exclusive_group()

    mode.add_argument(
        "--generate-only",
        action="store_true",
    )

    mode.add_argument(
        "--verify-only",
        action="store_true",
    )

    mode.add_argument(
        "--verify-video",
        type=Path,
    )

    args = parser.parse_args()

    if args.verify_video:
        verify(args.verify_video.resolve())
        return

    folder = args.output.resolve()
    folder.mkdir(parents=True, exist_ok=True)

    video = folder / "data-visualization.mp4"

    if not args.verify_only:
        project = make_project(folder)

        print(project)

        if args.generate_only:
            return

        base = args.base_url.rstrip("/")

        request = Request(
            base + "/__taa/export",
            data=project.read_bytes(),
            headers={
                "Content-Type": "application/json",
                "Origin": base,
                "x-taa-export-preset": "high",
            },
        )

        with urlopen(request, timeout=180) as response:
            require(
                response.headers.get_content_type()
                == "video/mp4",
                "Expected video/mp4 response.",
            )

            video.write_bytes(response.read())

    verify(video)


if __name__ == "__main__":
    main()