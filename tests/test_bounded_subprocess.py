
"""Tests for bounded media subprocess execution."""

import subprocess
import sys
import unittest

from scripts.pipeline.bounded_subprocess import (
    BoundedProcessError,
    run_bounded_process,
)

class BoundedSubprocessTests(unittest.TestCase):

    def execute(
        self,
        source,
        *,
        timeout=5,
        stdout_limit=1024,
        stderr_limit=1024,
    ):

        return run_bounded_process(
            [sys.executable, "-c", source],
            subprocess.DEVNULL,
            timeout=timeout,
            stdout_limit=stdout_limit,
            stderr_limit=stderr_limit,
        )

    def test_successful_execution(self):

        result = self.execute("print('success')")

        self.assertEqual(result.returncode, 0)
        self.assertEqual(
            result.stdout.strip(),
            b"success",
        )

    def test_diagnostic_capture(self):

        result = self.execute(
            "import sys; sys.stderr.write('diagnostic')"
        )

        self.assertEqual(
            result.stderr,
            b"diagnostic",
        )

    def test_exact_stdout_limit(self):

        result = self.execute(
            "import sys; "
            "sys.stdout.buffer.write(b'x' * 1024)"
        )

        self.assertEqual(len(result.stdout), 1024)

    def test_exact_stderr_limit(self):

        result = self.execute(
            "import sys; "
            "sys.stderr.buffer.write(b'x' * 1024)"
        )

        self.assertEqual(len(result.stderr), 1024)

    def test_stdout_overflow(self):

        with self.assertRaisesRegex(
            BoundedProcessError,
            "Standard output exceeded",
        ):

            self.execute(
                "import sys; "
                "sys.stdout.buffer.write(b'x' * 65536)"
            )

    def test_stderr_overflow(self):

        with self.assertRaisesRegex(
            BoundedProcessError,
            "Diagnostic output exceeded",
        ):

            self.execute(
                "import sys; "
                "sys.stderr.buffer.write(b'x' * 65536)"
            )

    def test_execution_timeout(self):

        with self.assertRaisesRegex(
            BoundedProcessError,
            "timed out",
        ):

            self.execute(
                "import time; time.sleep(10)",
                timeout=0.5,
            )

    def test_nonzero_exit(self):

        result = self.execute(
            "import sys; sys.exit(7)"
        )

        self.assertEqual(result.returncode, 7)

    def test_concurrent_output_capture(self):

        result = self.execute(
            "import sys; "
            "sys.stdout.buffer.write(b'a' * 131072); "
            "sys.stderr.buffer.write(b'b' * 131072)",
            stdout_limit=131072,
            stderr_limit=131072,
        )

        self.assertEqual(
            len(result.stdout),
            131072,
        )

        self.assertEqual(
            len(result.stderr),
            131072,
        )

    def test_invalid_timeout(self):

        with self.assertRaises(ValueError):
            self.execute("pass", timeout=0)

    def test_invalid_stdout_limit(self):

        with self.assertRaises(ValueError):
            self.execute("pass", stdout_limit=0)

    def test_invalid_stderr_limit(self):

        with self.assertRaises(ValueError):
            self.execute("pass", stderr_limit=0)

    def test_recovery_after_overflow(self):

        with self.assertRaises(BoundedProcessError):

            self.execute(
                "print('x' * 65536)"
            )

        result = self.execute(
            "print('recovered')"
        )

        self.assertEqual(result.returncode, 0)

        self.assertEqual(
            result.stdout.strip(),
            b"recovered",
        )

    def test_recovery_after_timeout(self):

        with self.assertRaises(BoundedProcessError):

            self.execute(
                "import time; time.sleep(10)",
                timeout=0.5,
            )

        result = self.execute("print('recovered')")

        self.assertEqual(result.returncode, 0)

if __name__ == "__main__":
    unittest.main()