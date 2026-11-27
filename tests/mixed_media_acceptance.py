"""Generate and verify a short Studio export with offline FFmpeg/libflite speech."""

import argparse
import base64
from array import array
import json
import math
from pathlib import Path
import struct
import subprocess
from urllib.request import Request, urlopen
import wave
import zlib

FPS, WIDTH, HEIGHT, RATE = 24, 360, 640, 24000
ROOT = Path(__file__).resolve().parents[1]


def command(*args):
    return subprocess.check_output(args)


def data_url(path, mime):
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def make_wav(path, duration, sample):
    pcm = array("h", (round(32767 * sample(i / RATE, i)) for i in range(round(duration * RATE))))
    with wave.open(str(path), "wb") as stream:
        stream.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        stream.writeframes(pcm.tobytes())


def sine(frequency, seconds):
    return math.sin(math.tau * frequency * seconds)


def make_assets(folder):
    voice = array("h")
    voice.frombytes(command("ffmpeg", "-v", "error", "-f", "lavfi",
                            "-i", "flite=text='T A A Studio check':voice=slt",
                            "-af", "atempo=1.35", "-ac", "1",
                            "-ar", str(RATE), "-f", "s16le", "-"))

    def narration(t, i):
        if t < .5:
            return .45 * sine(1700, t)
        if t >= 1.75:
            return .45 * sine(2000, t)
        j = i - RATE // 2
        spoken = voice[j] / 32768 if j < len(voice) else 0
        return spoken * .55 + .12 * sine(940, t)

    make_wav(folder / "narration.wav", 2.25, narration)
    make_wav(folder / "music.wav", 4, lambda t, _: .4 * sine(220, t))

    def chunk(tag, body):
        return struct.pack(">I", len(body)) + tag + body + struct.pack(">I", zlib.crc32(tag + body))

    row = b"\x00" + (bytes((240, 65, 180)) * 30 + bytes((100, 246, 225)) * 30)
    png = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 60, 40, 8, 2, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress(row * 40)) + chunk(b"IEND", b""))
    (folder / "raster.png").write_bytes(png)


def make_project(folder):
    make_assets(folder)
    def layer(name, kind, x, y, **props):
        return dict(id=name, type=kind, position=dict(x=x, y=y), **props)

    project = {
        "id": "studio-mixed-media-acceptance", "title": "Studio mixed-media acceptance", "version": "1.0.0",
        "settings": {
            "fps": FPS, "width": WIDTH, "height": HEIGHT,
            "background": {"type": "solid", "color": "#101827"},
            "captions": {"enabled": True, "bottom": 58, "fontSize": 30},
            "audio": {
                "narration": {"enabled": True, "volume": .8},
                "music": {"enabled": True, "src": data_url(folder / "music.wav", "audio/wav"),
                          "name": "Fixture music.wav", "durationInSeconds": 4, "volume": .5, "loop": False,
                          "duckingEnabled": True, "duckingVolume": .1, "fadeInSeconds": .5, "fadeOutSeconds": .5},
                "soundEffects": {"enabled": True, "volume": .5},
            },
        },
        "scenes": [
            {
                "id": "fixture-one", "name": "Trimmed narration", "durationInSeconds": 2.5, "timingMode": "fixed",
                "elements": [
                    layer("animated-title", "text", 50, 14, text="TAA STUDIO", color="#FFFFFF", fontSize=35,
                          width=310, start=4, end=48, duration=12, animation="slide"),
                    layer("turned-shape", "shape", 25, 47, shape="rectangle", width=84, height=28,
                          color="#FF7500", transform={"scale": 1.2, "rotation": 38}),
                    layer("imported-raster", "image", 72, 44, width=90, height=60, start=6, duration=10,
                          src=data_url(folder / "raster.png", "image/png")),
                    layer("taa-mascot", "mascot", 49, 65, size=86, pose="explaining", animation="bounce"),
                ],
                "recordedNarration": {
                    "src": data_url(folder / "narration.wav", "audio/wav"), "name": "Fixture narration.wav",
                    "durationInSeconds": 2.25, "trimIn": .5, "trimOut": 1.75,
                    "captions": [
                        {"start": .75, "end": 1, "text": "TAA STUDIO"},
                        {"start": 1, "end": 1.65, "text": "STUDIO CHECK"},
                    ],
                },
            },
            {
                "id": "fixture-two", "name": "Music and effect", "durationInSeconds": 1.5, "timingMode": "fixed",
                "background": {"type": "solid", "color": "#204C45"},
                "elements": [layer("second-shape", "shape", 50, 45, shape="circle", width=120,
                                   height=120, color="#FFD400", duration=8),
                             layer("vector-arrow", "shape", 20, 65, shape="arrow", width=80, height=40, color="#FFD400", duration=4, end=18),
                             layer("vector-phone", "shape", 50, 65, shape="phone", width=64, height=100, color="#FFD400", duration=4, end=18),
                             layer("vector-laptop", "shape", 80, 65, shape="laptop", width=100, height=60, color="#FFD400", duration=4, end=18),
                             layer("vector-triangle", "shape", 22.222222, 8.59375, shape="triangle", width=80, height=70, color="#FFD400", duration=4, end=18),
                             layer("vector-star", "shape", 77.777778, 8.59375, shape="star", width=80, height=80, color="#FFD400", duration=4, end=18),
                             layer("vector-monitor", "shape", 25, 25, shape="monitor", width=120, height=90, color="#FFD400", duration=4, end=18),
                             layer("vector-tablet", "shape", 77.777778, 23.4375, shape="tablet", width=72, height=96, color="#FFD400", duration=4, end=18),
                             layer("vector-controller", "shape", 20, 85, shape="controller", width=100, height=60, color="#FFD400", duration=4, end=18),
                             layer("vector-headphones", "shape", 50, 85, shape="headphones", width=80, height=80, color="#FFD400", duration=4, end=18),
                             layer("vector-smartwatch", "shape", 82, 85, shape="smartwatch", width=60, height=100, color="#FFD400", duration=4, end=18),
                             layer("vector-air-conditioner", "shape", 25, 12.5, shape="air-conditioner", width=140, height=60, color="#FFD400", start=18, duration=4),
                             layer("vector-battery", "shape", 75, 12.5, shape="battery", width=140, height=70, color="#FFD400", start=18, duration=4),
                             layer("vector-router", "shape", 25, 87.5, shape="router", width=140, height=100, color="#FFD400", start=18, duration=4),
                             layer("vector-television", "shape", 75, 87.5, shape="television", width=140, height=100, color="#FFD400", start=18, duration=4),
                             layer("vector-banknote", "shape", 25, 27.34375, shape="banknote", width=140, height=70, color="#FFD400", start=18, duration=4),
                             layer("vector-coin", "shape", 75, 27.34375, shape="coin", width=90, height=90, color="#FFD400", start=18, duration=4),
                             layer("vector-wallet", "shape", 25, 64.84375, shape="wallet", width=140, height=90, color="#FFD400", start=18, duration=4),
                             layer("vector-bank", "shape", 75, 64.84375, shape="bank", width=120, height=100, color="#FFD400", start=18, duration=4),
                             layer("vector-lightbulb", "shape", 50, 75.625, shape="lightbulb", width=80, height=40, color="#FFD400", start=18, duration=4)],
                "soundEffects": [{"id": "fixture-ding", "src": "audio/sfx/ding.wav", "start": 12, "volume": .55}],
            },
        ],
    }
    path = folder / "mixed-media-project.json"
    path.write_text(json.dumps(project, indent=2), encoding="utf-8")
    return path


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def verify(video):
    probe = json.loads(command("ffprobe", "-v", "error", "-count_frames", "-show_streams",
                               "-show_format", "-of", "json", str(video)))
    streams = {s["codec_type"]: s for s in probe["streams"]}
    visual, audio = streams["video"], streams["audio"]
    require((visual["codec_name"], audio["codec_name"]) == ("h264", "aac"), "Incorrect stream codecs.")
    require((visual["width"], visual["height"], visual["avg_frame_rate"], int(visual["nb_read_frames"]))
            == (WIDTH, HEIGHT, "24/1", 96), "Incorrect dimensions, frame rate or count.")
    require(abs(float(probe["format"]["duration"]) - 4) < .05, "Incorrect container duration.")
    command("ffmpeg", "-v", "error", "-xerror", "-i", str(video), "-f", "null", "-")

    frames = (2, 4, 5, 8, 15, 24, 28, 50, 59, 60, 75, 90)
    select = "+".join(f"eq(n\\,{frame})" for frame in frames)
    raw = command("ffmpeg", "-v", "error", "-i", str(video), "-an", "-vf", f"select={select}",
                  "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "rgb24", "-")
    frame_size = WIDTH * HEIGHT * 3
    require(len(raw) == len(frames) * frame_size, "Frame sampling did not return all expected frames.")

    def pixel(frame, x, y):
        offset = frames.index(frame) * frame_size + (y * WIDTH + x) * 3
        return tuple(raw[offset:offset + 3])

    def near(frame, x, y, color, limit=32):
        return sum(abs(a - b) for a, b in zip(pixel(frame, x, y), color)) < limit

    def whites(frame, region):
        x1, y1, x2, y2 = region
        return sum(min(pixel(frame, x, y)) > 185 for y in range(y1, y2, 2) for x in range(x1, x2, 2))

    require(near(59, 8, 8, (16, 24, 39)) and near(60, 8, 8, (32, 76, 69)), "Scene boundary mismatch.")
    require(near(4, 240, 280, (16, 24, 39)) and near(24, 240, 280, (240, 65, 180))
            and near(24, 277, 280, (100, 246, 225)), "Raster position or entrance timing mismatch.")
    require(near(24, 115, 320, (255, 117, 0)) and near(24, 126, 301, (16, 24, 39)),
            "Transformed rectangle does not match expected bounds.")
    require(near(75, 180, 288, (255, 212, 0)), "Second scene shape missing.")
    # Sample both the silhouette and the empty area of each vector.
    for name, filled, clear in [("arrow", (45, 416), (45, 400)),
                                ("phone", (151, 416), (180, 416)),
                                ("laptop", (258, 443), (288, 404)),
                                ("triangle", (80, 65), (46, 28)),
                                ("star", (280, 55), (244, 23)),
                                ("monitor", (90, 202), (90, 145)),
                                ("tablet", (246, 150), (280, 150)),
                                ("controller", (72, 538), (48, 538)),
                                ("headphones", (180, 508), (180, 544)),
                                ("smartwatch", (295, 510), (295, 544))]:
        require(near(75, *filled, (255, 212, 0)) and near(75, *clear, (32, 76, 69)),
                f"Incorrect {name} silhouette.")
    # Verify the second vector group after its entrance animation.
    for name, filled, clear in [
        ("air-conditioner", (90, 80), (90, 95)),
        ("battery", (240, 80), (295, 80)),
        ("router", (90, 599), (120, 560)),
        ("television", (270, 513), (270, 550)),
        ("banknote", (90, 175), (65, 155)),
        ("coin", (270, 172), (300, 175)),
        ("wallet", (55, 415), (145, 380)),
        ("bank", (270, 385), (270, 430)),
        ("lightbulb", (180, 480), (145, 500)),
    ]:
        require(near(90, *filled, (255, 212, 0))
                and near(90, *clear, (32, 76, 69)),
                f"Incorrect {name} silhouette.")

    require(near(75, 180, 480, (32, 76, 69)),
            "Lightbulb appeared before its scheduled start.")


    # Confirm that the first group is no longer visible.
    require(near(90, 210, 544, (32, 76, 69)),
            "First vector group did not end.")

    require(near(90, 180, 288, (255, 212, 0)),
            "Persistent second scene shape missing.")

    require(any(min(pixel(24, x, y)) > 210 for y in range(385, 435) for x in range(140, 211)),
            "Mascot eye highlights missing.")
    title = (0, 32, WIDTH, 145)
    captions = (0, 510, WIDTH, 585)
    require(whites(2, title) == 0 and whites(24, title) > 30 and whites(50, title) == 0,
            "Animated title timing mismatch.")
    counts = [whites(f, captions) for f in (5, 8, 15, 28)]
    require(counts[0] == counts[3] == 0 and min(counts[1:3]) > 15 and counts[1] != counts[2],
            f"Caption synchronisation or appearance mismatch: {counts}")

    samples = array("f")
    samples.frombytes(command("ffmpeg", "-v", "error", "-i", str(video), "-vn", "-ac", "1",
                              "-ar", str(RATE), "-f", "f32le", "-"))

    def signal(start, end):
        return samples[round(start * RATE):round(end * RATE)]

    def amplitude(frequency, start, end):
        window = signal(start, end)
        real = sum(value * sine(frequency, i / RATE) for i, value in enumerate(window))
        imag = sum(value * math.cos(math.tau * frequency * i / RATE) for i, value in enumerate(window))
        return 2 * math.hypot(real, imag) / len(window)

    peak = max(map(abs, samples))
    ducked = amplitude(220, .6, 1)
    bed = amplitude(220, 1.7, 2.1)
    voice = amplitude(940, .3, 1.1)
    trimmed = amplitude(940, 1.3, 1.5)
    require(.15 < peak < .98, f"Audio peak {peak:.3f} is silent or clipped.")
    require(voice > .05 and trimmed < .012, "Narration source trim or sync mismatch.")
    require(max(amplitude(f, .05, 1.2) for f in (1700, 2000)) < .025, "Trimmed source guards leaked.")
    require(.02 < ducked < bed * .4 and bed > .12, f"Ducking mismatch: {ducked:.3f} / {bed:.3f}.")
    require(amplitude(220, .02, .1) < ducked * .4 and amplitude(220, 3.9, 3.98) < bed * .35,
            "Music fade mismatch.")

    def residual(start, end):
        window = signal(start, end)
        energy = sum(value * value for value in window) / len(window)
        return math.sqrt(max(0, energy - amplitude(220, start, end) ** 2 / 2))

    # Allow for AAC encoder delay and pre-echo within roughly one video frame.
    require(residual(3, 3.2) > max(.012, residual(2.8, 2.95) * 3), "Sound effect missing or mistimed.")
    print(json.dumps({"video": "H.264, 360x640, 24 fps, 96 frames", "audio": "AAC",
                      "duration": probe["format"]["duration"], "decoded_peak": round(peak, 4),
                      "music_ducked_amplitude": round(ducked, 4), "music_full_amplitude": round(bed, 4),
                      "caption_white_sample_counts": counts}, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:5174")
    parser.add_argument("--output", type=Path, default=ROOT / "out" / "mixed-media-acceptance")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--generate-only", action="store_true")
    mode.add_argument("--verify-only", action="store_true")
    mode.add_argument("--verify-video", type=Path, help="Verify an MP4 produced by another render path.")
    args = parser.parse_args()
    if args.verify_video:
        verify(args.verify_video.resolve())
        return
    args.output.mkdir(parents=True, exist_ok=True)
    video = args.output / "mixed-media.mp4"
    if not args.verify_only:
        project = make_project(args.output.resolve())
        print(project)
        if args.generate_only:
            return
        base = args.base_url.rstrip("/")
        request = Request(base + "/__taa/export", data=project.read_bytes(),
                          headers={"Content-Type": "application/json", "Origin": base})
        with urlopen(request, timeout=180) as response:
            require(response.headers.get_content_type() == "video/mp4", "Expected video/mp4 from Studio.")
            video.write_bytes(response.read())
    verify(video.resolve())


if __name__ == "__main__":
    main()
