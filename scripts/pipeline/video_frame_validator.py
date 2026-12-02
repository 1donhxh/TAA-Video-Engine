
"""Decoded video frame validation policy."""

import math

MAXIMUM_DIMENSION = 4096
MAXIMUM_PIXELS = 16_777_216
MAXIMUM_FRAMES = 3600
MAXIMUM_DURATION = 60
MAXIMUM_FPS = 60

# Allow millisecond timestamp rounding in WebM.
TIMESTAMP_TOLERANCE = 0.001


def reject(message: str) -> None:

    raise ValueError(
        f"Invalid or unsupported video frame: {message}"
    )


class VideoFrameValidator:

    def __init__(self, expected: dict):

        self.expected_width = expected["width"]
        self.expected_height = expected["height"]

        self.frame_count = 0
        self.first_timestamp = None
        self.last_timestamp = None

    def inspect(
        self,
        *,
        width: int,
        height: int,
        pixel_format: str,
        sample_aspect_ratio: str,
        timestamp: float,
    ) -> None:

        if (
            type(width) is not int
            or type(height) is not int
            or not 1 <= width <= MAXIMUM_DIMENSION
            or not 1 <= height <= MAXIMUM_DIMENSION
            or width * height > MAXIMUM_PIXELS
        ):

            reject("Frame dimensions exceed limits.")

        if (
            width != self.expected_width
            or height != self.expected_height
        ):

            reject("Frame dimensions changed.")

        if pixel_format != "yuv420p":

            reject("Unsupported frame pixel format.")

        if sample_aspect_ratio not in ("1:1", "1/1"):

            reject("Unsupported frame aspect ratio.")

        if (
            type(timestamp) not in (int, float)
            or not math.isfinite(timestamp)
        ):

            reject("Invalid frame timestamp.")

        if self.frame_count >= MAXIMUM_FRAMES:

            reject("Maximum frame count exceeded.")

        if self.last_timestamp is not None:

            interval = timestamp - self.last_timestamp

            if interval <= 0:

                reject(
                    "Frame timestamps must increase."
                )

            minimum_interval = (
                1.0 / MAXIMUM_FPS
                - TIMESTAMP_TOLERANCE
            )

            if interval < minimum_interval:

                reject("Frame rate exceeds limits.")

        first = (
            timestamp
            if self.first_timestamp is None
            else self.first_timestamp
        )

        elapsed = timestamp - first

        if elapsed > MAXIMUM_DURATION:

            reject("Frame timeline exceeds limits.")

        # Update state only after validation succeeds.

        self.first_timestamp = first
        self.last_timestamp = timestamp
        self.frame_count += 1

    def finish(self, decoded_frame_count: int) -> dict:

        if self.frame_count == 0:

            reject("No inspected frames.")

        if (
            type(decoded_frame_count) is not int
            or decoded_frame_count != self.frame_count
        ):

            reject(
                "Inspected and decoded frame counts differ."
            )

        return {
            "frameCount": self.frame_count,
            "firstTimestamp": self.first_timestamp,
            "lastTimestamp": self.last_timestamp,
            "timestampSpan": (
                self.last_timestamp
                - self.first_timestamp
            ),
        }
