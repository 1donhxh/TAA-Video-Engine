
"""Render and independently verify reusable SVG media."""

import argparse
import base64
from datetime import datetime, timezone
from fractions import Fraction
import json
from pathlib import Path
from urllib.error import HTTPError

from reusable_raster_acceptance import (
    ROOT,
    WIDTH,
    HEIGHT,
    FPS,
    DURATION,
    FRAME_COUNT,
    NAVY,
    TEAL,
    PINK,
    CYAN,
    GREEN,
    YELLOW,
    require,
    command,
    make_png,
    make_asset,
    data_url,
    image,
    request,
    verify_missing_reference,
    render_direct,
    render_production,
)


NAMESPACE = "http://www.w3.org/2000/svg"


def make_svg_asset(
    asset_id,
    name,
    source,
    width,
    height,
):
    raw = source.encode("utf-8")

    encoded = base64.b64encode(
        raw
    ).decode("ascii")

    return {
        "id": asset_id,
        "name": name,
        "type": "svg",
        "mimeType": "image/svg+xml",
        "src": (
            "data:image/svg+xml;base64,"
            + encoded
        ),
        "sizeBytes": len(raw),
        "width": width,
        "height": height,
        "createdAt": datetime.now(
            timezone.utc
        ).isoformat(),
    }


def make_project(folder):
    rectangle = make_svg_asset(
        "shared-svg",
        "shared.svg",
        (
            f'<svg xmlns="{NAMESPACE}" '
            'viewBox="0 0 200 100">'
            '<rect width="100" height="100" '
            'fill="#F041B4"/>'
            '<rect x="100" width="100" '
            'height="100" fill="#64F6E1"/>'
            "</svg>"
        ),
        200,
        100,
    )

    circle = make_svg_asset(
        "circle-svg",
        "circle.svg",
        (
            f'<svg xmlns="{NAMESPACE}" '
            'width="120" height="120" '
            'viewBox="0 0 120 120">'
            '<circle cx="60" cy="60" r="50" '
            'fill="#22C55E"/>'
            "</svg>"
        ),
        120,
        120,
    )

    raster_path = folder / "raster.png"

    make_png(raster_path, YELLOW)

    raster = make_asset(
        "shared-raster",
        raster_path,
        "image/png",
    )

    project = {
        "id": "reusable-svg-acceptance",
        "title": "Reusable SVG Acceptance",
        "version": "1.0.0",
        "settings": {
            "width": WIDTH,
            "height": HEIGHT,
            "fps": FPS,
            "background": {
                "type": "solid",
                "color": "#101827",
            },
            "captions": {
                "enabled": False,
            },
            "audio": {
                "narration": {
                    "enabled": False,
                },
                "music": {
                    "enabled": False,
                },
                "soundEffects": {
                    "enabled": False,
                },
            },
        },
        "assets": [
            rectangle,
            circle,
            raster,
        ],
        "scenes": [
            {
                "id": "svg-scene-one",
                "name": "SVG Scene One",
                "durationInSeconds": 2,
                "timingMode": "fixed",
                "elements": [
                    image(
                        "svg-original",
                        25,
                        20,
                        120,
                        height=60,
                        assetId="shared-svg",
                    ),
                    image(
                        "svg-transformed",
                        75,
                        20,
                        80,
                        height=40,
                        assetId="shared-svg",
                        transform={
                            "scale": 1.5,
                            "rotation": 90,
                        },
                    ),
                    image(
                        "svg-transparent-circle",
                        50,
                        50,
                        160,
                        height=160,
                        assetId="circle-svg",
                    ),
                    image(
                        "svg-delayed",
                        50,
                        80,
                        200,
                        height=100,
                        assetId="shared-svg",
                        start=12,
                    ),
                ],
            },
            {
                "id": "svg-scene-two",
                "name": "SVG Scene Two",
                "durationInSeconds": 2,
                "timingMode": "fixed",
                "background": {
                    "type": "solid",
                    "color": "#204C45",
                },
                "elements": [
                    image(
                        "svg-cross-scene",
                        50,
                        20,
                        200,
                        height=100,
                        assetId="shared-svg",
                    ),
                    image(
                        "svg-circle-cross-scene",
                        50,
                        50,
                        160,
                        height=160,
                        assetId="circle-svg",
                    ),
                    image(
                        "raster-cross-scene",
                        50,
                        80,
                        160,
                        assetId="shared-raster",
                    ),
                ],
            },
        ],
    }

    # Exercise SVG automatic height inference.
    del project["scenes"][0]["elements"][0]["height"]

    elements = [
        element
        for scene in project["scenes"]
        for element in scene["elements"]
    ]

    require(
        len(project["assets"]) == 3,
        "Expected exactly three reusable assets.",
    )

    require(
        sum(
            element.get("assetId") == "shared-svg"
            for element in elements
        ) == 4,
        "Expected four references to one SVG.",
    )

    require(
        sum(
            element.get("assetId") == "circle-svg"
            for element in elements
        ) == 2,
        "Expected two references to the circle.",
    )

    require(
        all(
            "src" not in element
            for element in elements
        ),
        "Reusable elements contain duplicate sources.",
    )

    path = folder / "reusable-svg-project.json"

    path.write_text(
        json.dumps(project, indent=2),
        encoding="utf-8",
    )

    return path


def verify_unsafe_svg(base, project_path):
    config = json.loads(
        project_path.read_text(encoding="utf-8")
    )

    unsafe = (
        f'<svg xmlns="{NAMESPACE}" '
        'viewBox="0 0 200 100">'
        "<script>alert(1)</script>"
        "</svg>"
    )

    config["assets"][0] = make_svg_asset(
        "shared-svg",
        "unsafe.svg",
        unsafe,
        200,
        100,
    )

    payload = json.dumps(config).encode("utf-8")

    for endpoint in (
        "/__taa/export",
        "/__taa/export/production",
    ):
        try:
            with request(
                base,
                endpoint,
                data=payload,
                headers={
                    "Content-Type": "application/json",
                    "x-taa-export-preset": "high",
                    "x-taa-production-profile": "draft",
                },
            ) as response:
                raise RuntimeError(
                    f"Unsafe SVG accepted by {endpoint}: "
                    f"HTTP {response.status}"
                )

        except HTTPError as error:
            message = error.read().decode(
                "utf-8",
                errors="replace",
            )

            require(
                error.code == 400,
                f"Unexpected status: "
                f"{error.code}: {message}",
            )

            require(
                any(
                    term in message.lower()
                    for term in (
                        "unsafe",
                        "script",
                        "not allowed",
                    )
                ),
                f"Unexpected rejection: {message}",
            )

            print(
                f"PASS: unsafe SVG rejected by {endpoint}."
            )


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

    require(
        "video" in streams,
        "Missing video stream.",
    )

    visual = streams["video"]

    require(
        visual["codec_name"] == "h264",
        "Expected H.264 video.",
    )

    require(
        (
            visual["width"],
            visual["height"],
        ) == (WIDTH, HEIGHT),
        "Incorrect output dimensions.",
    )

    require(
        Fraction(
            visual["avg_frame_rate"]
        ) == FPS,
        "Incorrect output FPS.",
    )

    require(
        int(
            visual["nb_read_frames"]
        ) == FRAME_COUNT,
        "Incorrect decoded frame count.",
    )

    require(
        abs(
            float(probe["format"]["duration"])
            - DURATION
        ) < 0.05,
        "Incorrect video duration.",
    )

    require(
        "audio" not in streams,
        "Unexpected audio in silent fixture.",
    )

    command(
        "ffmpeg",
        "-v", "error",
        "-xerror",
        "-i", str(video),
        "-f", "null",
        "-",
    )

    print("PASS: MP4 integrity and full decoding.")

    frames = (
        10,
        24,
        40,
        47,
        48,
        60,
        80,
        95,
    )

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
        "Missing sampled frames.",
    )

    checks = 0

    def check(frame, x, y, expected, label):
        nonlocal checks

        offset = (
            frames.index(frame) * frame_size
            + (y * WIDTH + x) * 3
        )

        actual = tuple(
            raw[offset:offset + 3]
        )

        difference = sum(
            abs(a - b)
            for a, b in zip(actual, expected)
        )

        require(
            difference < 60,
            (
                f"{label}: frame={frame}, "
                f"position=({x}, {y}), "
                f"expected={expected}, "
                f"actual={actual}"
            ),
        )

        checks += 1

        print(f"PASS: {label}")

    # Original SVG and automatic aspect ratio.
    check(24, 60, 128, PINK, "SVG left half")
    check(24, 120, 128, CYAN, "SVG right half")
    check(24, 60, 105, PINK, "SVG upper extent")
    check(24, 120, 150, CYAN, "SVG lower extent")
    check(24, 90, 90, NAVY, "SVG upper boundary")
    check(24, 90, 166, NAVY, "SVG lower boundary")

    # Independent rotation and scaling.
    check(24, 270, 95, PINK, "Rotated SVG top")
    check(24, 270, 161, CYAN, "Rotated SVG bottom")
    check(24, 270, 75, PINK, "Scaled SVG upper extent")
    check(24, 270, 180, CYAN, "Scaled SVG lower extent")
    check(24, 270, 60, NAVY, "Outside transformed SVG")

    # Circle and transparent corners.
    check(24, 180, 320, GREEN, "SVG circle center")
    check(24, 140, 320, GREEN, "SVG circle interior")
    check(24, 110, 250, NAVY, "Transparent SVG corner")
    check(40, 180, 320, GREEN, "SVG circle persistence")

    # Delayed timeline start.
    check(10, 130, 512, NAVY, "SVG before start")
    check(24, 130, 512, PINK, "SVG after start left")
    check(24, 230, 512, CYAN, "SVG after start right")
    check(40, 130, 512, PINK, "Delayed SVG persistence")

    # Scene transition.
    check(47, 8, 8, NAVY, "Scene one background")
    check(48, 8, 8, TEAL, "Scene two background")

    # Cross-scene reuse.
    check(60, 130, 128, PINK, "Reused SVG left")
    check(60, 230, 128, CYAN, "Reused SVG right")
    check(80, 130, 128, PINK, "Reused SVG persistence")
    check(60, 180, 320, GREEN, "Reused circle center")
    check(60, 110, 250, TEAL, "Reused circle transparency")
    check(95, 180, 320, GREEN, "Circle final frame")

    # Mixed-media raster compatibility.
    check(60, 180, 512, YELLOW, "Mixed raster rendering")
    check(80, 180, 512, YELLOW, "Mixed raster persistence")
    check(95, 180, 512, YELLOW, "Mixed raster final frame")

    require(
        checks == 30,
        "Incorrect pixel check count.",
    )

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
                "pixel_checks": checks,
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
        default=ROOT / "out" / "reusable-svg-acceptance",
    )

    parser.add_argument(
        "--route",
        choices=("direct", "production"),
        default="direct",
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

    folder.mkdir(
        parents=True,
        exist_ok=True,
    )

    video = folder / (
        f"reusable-svg-{args.route}.mp4"
    )

    if not args.verify_only:
        project = make_project(folder)

        print(f"Fixture: {project}")

        if args.generate_only:
            return

        base = args.base_url.rstrip("/")

        verify_missing_reference(
            base,
            project,
        )

        verify_unsafe_svg(
            base,
            project,
        )

        if args.route == "production":
            render_production(
                base,
                project,
                video,
            )
        else:
            render_direct(
                base,
                project,
                video,
            )

    verify(video)

    print(
        "\nREUSABLE SVG ACCEPTANCE PASSED"
    )


if __name__ == "__main__":
    main()
