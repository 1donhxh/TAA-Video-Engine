import ctypes
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from ctypes import wintypes
from pathlib import Path
from time import monotonic, sleep


@unittest.skipUnless(os.name == "nt" and shutil.which("ffmpeg"), "Windows and FFmpeg required")
class WindowsMediaJobTests(unittest.TestCase):
    def test_terminating_worker_stops_its_ffmpeg(self):
        worker = """
import pathlib, subprocess, sys
from scripts.pipeline.windows_media_job import own_media_process_tree
own_media_process_tree()
child = subprocess.Popen(['ffmpeg', '-v', 'error', '-nostdin', '-re', '-f', 'lavfi',
    '-i', 'color=s=16x16:r=1:d=12', '-f', 'null', '-'])
pathlib.Path(sys.argv[1]).write_text(str(child.pid))
child.wait()
"""
        kernel = ctypes.WinDLL("kernel32", use_last_error=True)
        kernel.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
        kernel.OpenProcess.restype = wintypes.HANDLE
        kernel.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]
        kernel.CloseHandle.argtypes = [wintypes.HANDLE]
        with tempfile.TemporaryDirectory() as folder:
            pidfile = Path(folder, "child.pid")
            with subprocess.Popen([sys.executable, "-c", worker, str(pidfile)]) as parent:
                try:
                    deadline = monotonic() + 8
                    while not pidfile.exists() or not pidfile.stat().st_size:
                        self.assertIsNone(parent.poll())
                        self.assertLess(monotonic(), deadline)
                        sleep(.05)
                    child = kernel.OpenProcess(0x100000, False, int(pidfile.read_text()))
                    self.assertTrue(child)
                    try:
                        self.assertEqual(kernel.WaitForSingleObject(child, 0), 258)
                        parent.kill()
                        parent.wait(timeout=5)
                        self.assertEqual(kernel.WaitForSingleObject(child, 3000), 0)
                    finally:
                        kernel.CloseHandle(child)
                finally:
                    if parent.poll() is None:
                        parent.kill()
