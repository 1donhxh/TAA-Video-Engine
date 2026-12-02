
"""Render and independently verify reusable raster media in Studio."""

import argparse
import base64
from datetime import datetime, timezone
from fractions import Fraction
import json
from pathlib import Path
import struct
import subprocess
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import zlib


ROOT = Path(__file__).resolve().parents[1]

FPS = 24
WIDTH = 360
HEIGHT = 640
DURATION = 4
FRAME_COUNT = FPS * DURATION

NAVY = (16, 24, 39)
TEAL = (32, 76, 69)
PINK = (240, 65, 180)
CYAN = (100, 246, 225)
ORANGE = (255, 117, 0)
GREEN = (34, 197, 94)
YELLOW = (251, 195, 46)


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def command(*args):
    return subprocess.check_output(args)


def png_chunk(tag, body):
    return (
        struct.pack(">I", len(body))
        + tag
        + body
        + struct.pack(">I", zlib.crc32(tag + body))
    )


def make_png(path, left, right=None):
    width = 80
    height = 60

    right = left if right is None else right

    row = (
        b"\x00"
        + bytes(left) * 40
        + bytes(right) * 40
    )

    png = (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(
            b"IHDR",
            struct.pack(
                ">IIBBBBB",
                width,
                height,
                8,
                2,
                0,
                0,
                0,
            ),
        )
        + png_chunk(
            b"IDAT",
            zlib.compress(row * height),
        )
        + png_chunk(b"IEND", b"")
    )

    path.write_bytes(png)


def data_url(path, mime):
    payload = base64.b64encode(
        path.read_bytes()
    ).decode("ascii")

    return f"data:{mime};base64,{payload}"


def make_asset(asset_id, path, mime):
    return {
        "id": asset_id,
        "name": path.name,
        "type": "image",
        "mimeType": mime,
        "src": data_url(path, mime),
        "sizeBytes": path.stat().st_size,
        "width": 80,
        "height": 60,
        "createdAt": datetime.now(
            timezone.utc
        ).isoformat(),
    }


def make_assets(folder):
    png = folder / "shared.png"
    jpeg_source = folder / "jpeg-source.png"
    webp_source = folder / "webp-source.png"
    jpeg = folder / "orange.jpg"
    webp = folder / "green.webp"
    legacy = folder / "legacy.png"

    make_png(png, PINK, CYAN)
    make_png(jpeg_source, ORANGE)
    make_png(webp_source, GREEN)
    make_png(legacy, YELLOW)

    command(
        "ffmpeg",
        "-v", "error",
        "-y",
        "-i", str(jpeg_source),
        "-frames:v", "1",
        "-threads", "1",
        "-c:v", "mjpeg",
        "-q:v", "2",
        str(jpeg),
    )

    command(
        "ffmpeg",
        "-v", "error",
        "-y",
        "-i", str(webp_source),
        "-frames:v", "1",
        "-threads", "1",
        "-c:v", "libwebp",
        "-lossless", "1",
        str(webp),
    )

    assets = [
        make_asset(
            "shared-png",
            png,
            "image/png",
        ),
        make_asset(
            "orange-jpeg",
            jpeg,
            "image/jpeg",
        ),
        make_asset(
            "green-webp",
            webp,
            "image/webp",
        ),
    ]

    return assets, data_url(
        legacy,
        "image/png",
    )


def image(element_id, x, y, width, **props):
    return {
        "id": element_id,
        "name": element_id,
        "type": "image",
        "position": {
            "x": x,
            "y": y,
        },
        "width": width,
        "height": width * 0.75,
        "opacity": 1,
        "rotation": 0,
        "start": 0,
        "duration": 8,
        **props,
    }


def make_project(folder):
    assets, legacy_src = make_assets(folder)

    project = {
        "id": "reusable-raster-acceptance",
        "title": "Reusable Raster Acceptance",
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
        "assets": assets,
        "scenes": [
            {
                "id": "raster-scene-one",
                "name": "Raster Scene One",
                "durationInSeconds": 2,
                "timingMode": "fixed",
                "elements": [
                    image(
                        "png-original",
                        25,
                        20,
                        120,
                        assetId="shared-png",
                    ),
                    image(
                        "png-transformed",
                        75,
                        20,
                        80,
                        assetId="shared-png",
                        transform={
                            "scale": 1.5,
                            "rotation": 90,
                        },
                    ),
                    image(
                        "jpeg-original",
                        50,
                        50,
                        200,
                        assetId="orange-jpeg",
                    ),
                    image(
                        "webp-original",
                        50,
                        80,
                        200,
                        assetId="green-webp",
                        start=12,
                    ),
                ],
            },
            {
                "id": "raster-scene-two",
                "name": "Raster Scene Two",
                "durationInSeconds": 2,
                "timingMode": "fixed",
                "background": {
                    "type": "solid",
                    "color": "#204C45",
                },
                "elements": [
                    image(
                        "png-cross-scene",
                        50,
                        20,
                        200,
                        assetId="shared-png",
                    ),
                    image(
                        "webp-cross-scene",
                        50,
                        50,
                        160,
                        assetId="green-webp",
                    ),
                    image(
                        "legacy-direct-image",
                        50,
                        80,
                        160,
                        src=legacy_src,
                    ),
                ],
            },
        ],
    }

    require(
        len(project["assets"]) == 3,
        "Expected exactly three reusable assets.",
    )

    elements = [
        element
        for scene in project["scenes"]
        for element in scene["elements"]
    ]

    require(
        sum(
            element.get("assetId") == "shared-png"
            for element in elements
        ) == 3,
        "Expected three references to the same PNG.",
    )

    require(
        sum(
            element.get("assetId") == "green-webp"
            for element in elements
        ) == 2,
        "Expected two references to the same WebP.",
    )

    require(
        all(
            "src" not in element
            for element in elements
            if "assetId" in element
        ),
        "Reusable elements contain duplicate image data.",
    )

    path = folder / "reusable-raster-project.json"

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
        Fraction(visual["avg_frame_rate"]) == FPS,
        "Incorrect output FPS.",
    )

    require(
        int(visual["nb_read_frames"]) == FRAME_COUNT,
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
        "Missing sampled video frames.",
    )

    def pixel(frame, x, y):
        offset = (
            frames.index(frame) * frame_size
            + (y * WIDTH + x) * 3
        )

        return tuple(
            raw[offset:offset + 3]
        )

    checks = 0

    def check(frame, x, y, expected, label):
        nonlocal checks

        actual = pixel(frame, x, y)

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

    # Original PNG: left and right halves.
    check(24, 60, 128, PINK, "PNG left half")
    check(24, 120, 128, CYAN, "PNG right half")

    # Rotated PNG: horizontal halves become vertical.
    check(24, 270, 95, PINK, "Rotated PNG top")
    check(24, 270, 161, CYAN, "Rotated PNG bottom")

    # Verify transformed bounds and independent instances.
    check(24, 270, 75, PINK, "Scaled PNG extent")
    check(24, 270, 185, CYAN, "Scaled PNG lower extent")
    check(24, 270, 60, NAVY, "Outside rotated PNG")
    check(24, 90, 75, NAVY, "Original PNG bounds")

    print("PASS: reusable PNG and independent transforms.")

    # JPEG color and persistence.
    check(24, 180, 320, ORANGE, "JPEG center")
    check(40, 120, 300, ORANGE, "JPEG persistence")

    print("PASS: reusable JPEG rendering.")

    # WebP appears only after its scheduled start.
    check(10, 180, 512, NAVY, "WebP before start")
    check(24, 180, 512, GREEN, "WebP after start")
    check(40, 180, 512, GREEN, "WebP persistence")

    print("PASS: reusable WebP rendering and timing.")

    # Scene boundary.
    check(47, 8, 8, NAVY, "Scene one background")
    check(48, 8, 8, TEAL, "Scene two background")

    # Cross-scene reuse.
    check(60, 130, 128, PINK, "Reused PNG left")
    check(60, 230, 128, CYAN, "Reused PNG right")
    check(80, 130, 128, PINK, "Reused PNG persistence")
    check(60, 180, 320, GREEN, "Reused WebP")
    check(95, 180, 320, GREEN, "Reused WebP final frame")

    print("PASS: scene boundary and cross-scene reuse.")

    # Legacy image remains supported.
    check(60, 180, 512, YELLOW, "Legacy image")
    check(80, 180, 512, YELLOW, "Legacy persistence")
    check(95, 180, 512, YELLOW, "Legacy final frame")

    print("PASS: legacy direct image compatibility.")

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


def request(base, path, data=None, headers=None):
    request_headers = {
        "Origin": base,
        **(headers or {}),
    }

    return urlopen(
        Request(
            base + path,
            data=data,
            headers=request_headers,
        ),
        timeout=180,
    )


def verify_missing_reference(base, project_path):
    config = json.loads(
        project_path.read_text(
            encoding="utf-8"
        )
    )

    config["scenes"][0]["elements"][0]["assetId"] = (
        "nonexistent-media"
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
                    f"Invalid media accepted by {endpoint}: "
                    f"HTTP {response.status}"
                )

        except HTTPError as error:
            message = error.read().decode(
                "utf-8",
                errors="replace",
            )

            require(
                error.code == 400,
                f"Unexpected rejection status: "
                f"{error.code}: {message}",
            )

            require(
                any(
                    term in message.lower()
                    for term in (
                        "asset",
                        "media",
                        "reference",
                    )
                ),
                f"Unexpected rejection message: {message}",
            )

            print(
                f"PASS: missing asset rejected by {endpoint}."
            )


def render_direct(base, project, video):
    with request(
        base,
        "/__taa/export",
        data=project.read_bytes(),
        headers={
            "Content-Type": "application/json",
            "x-taa-export-preset": "high",
        },
    ) as response:
        require(
            response.headers.get_content_type()
            == "video/mp4",
            "Expected video/mp4 response.",
        )

        video.write_bytes(response.read())


def render_production(base, project, video):
    with request(
        base,
        "/__taa/export/production",
        data=project.read_bytes(),
        headers={
            "Content-Type": "application/json",
            "x-taa-production-profile": "draft",
        },
    ) as response:
        require(
            response.status == 202,
            "Expected production job acceptance.",
        )

        job = json.load(response)

    job_path = (
        "/__taa/export/jobs/"
        + job["id"]
    )

    deadline = time.monotonic() + 300

    while time.monotonic() < deadline:
        with request(
            base,
            job_path,
        ) as response:
            job = json.load(response)

        state = job["state"]

        require(
            state not in (
                "failed",
                "cancelled",
                "canceled",
            ),
            f"Production export failed: {job}",
        )

        if state == "completed":
            break

        time.sleep(0.5)

    else:
        raise RuntimeError(
            "Production export timed out."
        )

    checks = job["productionQuality"]["checks"]

    require(
        bool(checks),
        "Missing production quality checks.",
    )

    require(
        all(check["passed"] for check in checks),
        f"Production quality check failed: {checks}",
    )

    with request(
        base,
        job_path + "/download",
    ) as response:
        require(
            response.status == 200,
            "Production download failed.",
        )

        video.write_bytes(response.read())

    require(
        video.stat().st_size
        == job["verification"]["sizeBytes"],
        "Downloaded production file size mismatch.",
    )

    print("PASS: Python production quality report.")
    print("PASS: verified production MP4 downloaded.")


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
        default=ROOT / "out" / "reusable-raster-acceptance",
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
        f"reusable-raster-{args.route}.mp4"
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
        "\nREUSABLE RASTER ACCEPTANCE PASSED"
    )


if __name__ == "__main__":
    main()
