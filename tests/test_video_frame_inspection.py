"""Exercise the frame filter and its report using small, generated media."""

import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from scripts.pipeline.video_decode_validator import decode_verified_video, inspect_frame_report
from scripts.pipeline.video_full_validator import validate_full_video


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg tools required")
class FrameInspectionTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        self.expected = {"width": 32, "height": 32, "fps": 24, "durationInSeconds": 0.5}

    def ffmpeg(self, *args):
        return subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", *args],
                              cwd=self.folder, capture_output=True, check=True, timeout=15)

    def clip(self, name="input.mp4", size="32x32", filters="null"):
        self.ffmpeg("-v", "error", "-f", "lavfi", "-i", f"color=s={size}:r=24:d=0.5",
                    "-threads", "1", "-vf", filters, "-fps_mode", "passthrough",
                    "-c:v", "libx264", "-bf", "0", "-enc_time_base", "1:1000", name)
        return (self.folder / name).read_bytes()

    def test_resolution_change_and_recovery(self):
        valid = self.clip("first.mp4")
        self.clip("second.mp4", size="64x32")
        (self.folder / "clips.txt").write_text("file 'first.mp4'\nfile 'second.mp4'\n")
        self.ffmpeg("-v", "error", "-f", "concat", "-i", "clips.txt", "-c", "copy", "joined.mp4")
        with self.assertRaisesRegex(ValueError, "changed|dimensions|decoder reported"):
            validate_full_video((self.folder / "joined.mp4").read_bytes(), "video/mp4")
        self.assertEqual(validate_full_video(valid, "video/mp4")["width"], 32)

    def test_frame_properties_before_conversion(self):
        for index, (filters, reason) in enumerate([
            ("format=yuv444p", "pixel format"), ("setsar=2", "aspect ratio"),
            ("settb=1/1000,setpts='if(eq(N,1),5,PTS)'", "Frame rate"),
        ]):
            with self.subTest(filters=filters):
                media = self.clip(f"clip{index}.mp4", filters=filters)
                with self.assertRaisesRegex(ValueError, reason):
                    decode_verified_video(media, "video/mp4", self.expected)

    def test_real_filter_records_and_incomplete_observations(self):
        # Exercise duplicate and backward PTS before muxers can normalize them.
        for expression, reason in [("PTS+120", None), ("0", "increase"), ("-PTS", "increase")]:
            with self.subTest(expression=expression):
                report = self.ffmpeg("-loglevel", "repeat+level+info", "-nostats", "-f", "lavfi",
                                     "-i", "color=s=32x32:r=24:d=0.125", "-vf",
                                     f"setpts={expression},showinfo@taa=checksum=0", "-fps_mode",
                                     "passthrough", "-f", "null", "-").stderr
                if reason:
                    with self.assertRaisesRegex(ValueError, reason):
                        inspect_frame_report(report, self.expected, 3)
                else:
                    inspect_frame_report(report, self.expected, 3)
                    for diagnostics, count in [(b"", 3), (report, 4),
                                               (report + b"\n[error] decode failure\n", 3)]:
                        with self.assertRaises(ValueError):
                            inspect_frame_report(diagnostics, self.expected, count)
