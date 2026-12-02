"""Check decoded video pixels before, during and after a trimmed split clip."""

import argparse
import json
from pathlib import Path
import tempfile
from urllib.error import HTTPError

from reusable_raster_acceptance import command, data_url, make_asset, make_png, render_direct, render_production
from reusable_svg_acceptance import make_svg_asset


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://127.0.0.1:5174")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as folder:
        directory = Path(folder)
        source = directory / "source.mp4"
        command("ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=red:s=96x64:r=24:d=1",
                "-f", "lavfi", "-i", "color=blue:s=96x64:r=24:d=1",
                "-filter_complex_threads", "1", "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0",
                "-c:v", "libx264", "-threads", "1", str(source))
        asset = {"id": "source", "name": "source.mp4", "type": "video", "mimeType": "video/mp4",
                 "src": data_url(source, "video/mp4"), "sizeBytes": source.stat().st_size,
                 "width": 96, "height": 64, "durationInSeconds": 2, "createdAt": "2026-12-02T00:00:00Z"}
        layer = {"type": "video", "assetId": "source", "position": {"x": 50, "y": 50},
                 "width": 96, "sourceStart": .5, "sourceEnd": 1.5}
        raster_path = directory / "green.png"
        make_png(raster_path, (0, 220, 0))
        raster = make_asset("raster", raster_path, "image/png")
        svg = make_svg_asset("svg", "yellow.svg",
                             '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60">'
                             '<rect width="80" height="60" fill="#ffdd00"/></svg>', 80, 60)
        images = [{"type": "image", "id": asset_id, "assetId": asset_id,
                   "width": 80, "position": {"x": x, "y": 70}, "duration": 1}
                  for asset_id, x in (("raster", 25), ("svg", 75))]
        config = {"id": "video-acceptance", "title": "Reusable video", "version": "1.0.0",
                  "settings": {"fps": 24, "width": 360, "height": 640,
                               "background": {"type": "solid", "color": "#101827"}},
                  "assets": [asset, raster, svg], "scenes": [{"id": "scene", "name": "Trimmed video",
                      "durationInSeconds": 2, "timingMode": "fixed", "elements": [
                          {**layer, "id": "left", "start": 4, "end": 16},
                          {**layer, "id": "right", "start": 16, "end": 28, "animationOffset": 12},
                          *images,
                      ]}]}
        project = directory / "project.json"
        project.write_text(json.dumps(config), encoding="utf-8")
        for render in (render_direct, render_production):
            output = directory / (render.__name__ + ".mp4")
            try:
                render(args.base_url.rstrip("/"), project, output)
            except HTTPError as error:
                raise RuntimeError(f"{render.__name__} HTTP {error.code}: {error.read().decode()}") from error
            pixels = command("ffmpeg", "-v", "error", "-i", str(output), "-an", "-vf",
                             "select='eq(n,3)+eq(n,15)+eq(n,17)+eq(n,28)',crop=2:2,scale=1:1",
                             "-fps_mode", "passthrough", "-pix_fmt", "rgb24", "-f", "rawvideo", "-")
            if len(pixels) != 12:
                raise AssertionError(f"Expected four frame samples, got {len(pixels) // 3}.")
            for actual, expected in zip(pixels, (16, 24, 39, 253, 0, 0, 0, 0, 254, 16, 24, 39)):
                if abs(actual - expected) > 24:
                    raise AssertionError(f"{render.__name__} returned unexpected pixels: {list(pixels)}")
            print(f"PASS: {render.__name__} preserves source trim and split continuity.")
            for x, expected in [(90, (0, 220, 0)), (270, (255, 221, 0))]:
                pixel = command("ffmpeg", "-v", "error", "-i", str(output), "-an", "-vf",
                                f"select='eq(n,17)',scale=360:640,crop=2:2:{x}:448,scale=1:1",
                                "-frames:v", "1", "-pix_fmt", "rgb24", "-f", "rawvideo", "-")
                if len(pixel) != 3 or any(abs(a - b) > 24 for a, b in zip(pixel, expected)):
                    raise AssertionError(f"{render.__name__} mixed-media pixel at x={x}: {list(pixel)}")
            print(f"PASS: {render.__name__} renders raster and SVG alongside the embedded clip.")


if __name__ == "__main__":
    main()
