
"""Bounded subprocess execution for media inspection."""

import subprocess
import threading

from dataclasses import dataclass


class BoundedProcessError(ValueError):
    """A subprocess exceeded its execution policy."""


@dataclass(frozen=True)
class BoundedProcessResult:
    returncode: int
    stdout: bytes
    stderr: bytes


def run_bounded_process(
    command,
    stream,
    *,
    timeout: float,
    stdout_limit: int,
    stderr_limit: int,
) -> BoundedProcessResult:

    if timeout <= 0:
        raise ValueError("Timeout must be positive.")

    if stdout_limit <= 0 or stderr_limit <= 0:
        raise ValueError("Output limits must be positive.")

    stdout = bytearray()
    stderr = bytearray()

    failures = []
    failure_lock = threading.Lock()

    with subprocess.Popen(
        command,
        stdin=stream,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        shell=False,
    ) as process:

        def terminate():
            try:
                process.kill()
            except ProcessLookupError:
                pass

        def fail(message):

            with failure_lock:
                failures.append(message)

            terminate()

        def read_output(pipe, target, limit, name):

            try:

                while True:

                    chunk = pipe.read1(4096)

                    if not chunk:
                        break

                    if len(target) + len(chunk) > limit:

                        fail(
                            f"{name} exceeded its output limit."
                        )

                        return

                    target.extend(chunk)

            except (OSError, ValueError):

                fail(
                    f"Unable to read {name}."
                )

        readers = [
            threading.Thread(
                target=read_output,
                args=(
                    process.stdout,
                    stdout,
                    stdout_limit,
                    "Standard output",
                ),
                daemon=True,
            ),
            threading.Thread(
                target=read_output,
                args=(
                    process.stderr,
                    stderr,
                    stderr_limit,
                    "Diagnostic output",
                ),
                daemon=True,
            ),
        ]

        timed_out = False
        started = []

        try:

            for reader in readers:
                reader.start()
                started.append(reader)

            process.wait(timeout=timeout)

        except subprocess.TimeoutExpired:

            timed_out = True
            terminate()

        finally:

            if process.poll() is None:
                terminate()

            process.wait()

            for reader in started:
                reader.join(timeout=5)

        if timed_out:
            raise BoundedProcessError(
                "Subprocess execution timed out."
            )

        if any(reader.is_alive() for reader in started):
            raise BoundedProcessError(
                "Subprocess output did not close."
            )

        if failures:
            raise BoundedProcessError(failures[0])

        return BoundedProcessResult(
            returncode=process.returncode,
            stdout=bytes(stdout),
            stderr=bytes(stderr),
        )
