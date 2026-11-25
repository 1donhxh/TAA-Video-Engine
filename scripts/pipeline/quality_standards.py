
import math


QUALITY_STANDARDS = {
    "aspectRatio": "9:16",
    "videoCodec": "h264",
    "audioCodec": "aac",
    "pixelFormats": ("yuv420p", "yuvj420p"),
    "minimumDuration": 1.0,
    "maximumDuration": 60.0,
    "fpsTolerance": 0.01,
    "durationTolerance": 0.15,
    "minimumAudioSampleRate": 44100,
}


def evaluate_quality(
    report: dict,
    expected_width: int,
    expected_height: int,
    expected_fps: int,
    require_audio: bool = True,
    expected_duration: float | None = None,
    require_integrity: bool = True,
) -> dict:

    checks = []

    def add_check(
        name: str,
        passed: bool,
        expected,
        actual,
    ):
        checks.append({
            "name": name,
            "passed": bool(passed),
            "expected": expected,
            "actual": actual,
        })

    video = report.get("video", {})
    audio = report.get("audio", {})

    duration = report.get("durationSeconds", 0)

    # Video stream
    add_check(
        "Video stream",
        video.get("present", False),
        True,
        video.get("present", False),
    )

    # Container
    formats = (
        report.get("format") or ""
    ).split(",")

    add_check(
        "MP4 container",
        "mp4" in formats,
        "mp4",
        report.get("format"),
    )

    # Resolution
    actual_resolution = [
        video.get("width", 0),
        video.get("height", 0),
    ]

    expected_resolution = [
        expected_width,
        expected_height,
    ]

    add_check(
        "Resolution",
        actual_resolution == expected_resolution,
        expected_resolution,
        actual_resolution,
    )

    # Aspect ratio
    add_check(
        "Aspect ratio",
        video.get("aspectRatio")
        == QUALITY_STANDARDS["aspectRatio"],
        QUALITY_STANDARDS["aspectRatio"],
        video.get("aspectRatio"),
    )

    # Frame rate
    actual_fps = video.get("fps", 0)

    add_check(
        "Frame rate",
        math.isclose(
            actual_fps,
            expected_fps,
            rel_tol=0,
            abs_tol=QUALITY_STANDARDS["fpsTolerance"],
        ),
        expected_fps,
        actual_fps,
    )

    # Video codec
    add_check(
        "Video codec",
        video.get("codec")
        == QUALITY_STANDARDS["videoCodec"],
        QUALITY_STANDARDS["videoCodec"],
        video.get("codec"),
    )

    # Pixel format
    add_check(
        "Pixel format",
        video.get("pixelFormat")
        in QUALITY_STANDARDS["pixelFormats"],
        list(QUALITY_STANDARDS["pixelFormats"]),
        video.get("pixelFormat"),
    )

    # Duration range
    minimum = QUALITY_STANDARDS["minimumDuration"]
    maximum = QUALITY_STANDARDS["maximumDuration"]

    add_check(
        "Duration range",
        minimum <= duration <= maximum,
        f"{minimum}-{maximum} seconds",
        duration,
    )

    # Expected duration
    if expected_duration is not None:

        add_check(
            "Expected duration",
            math.isclose(
                duration,
                expected_duration,
                rel_tol=0,
                abs_tol=QUALITY_STANDARDS[
                    "durationTolerance"
                ],
            ),
            expected_duration,
            duration,
        )

    # File size
    add_check(
        "Nonempty file",
        report.get("sizeBytes", 0) > 0,
        "Greater than zero bytes",
        report.get("sizeBytes", 0),
    )

    # Required audio stream
    if require_audio:

        add_check(
            "Audio stream",
            audio.get("present", False),
            True,
            audio.get("present", False),
        )

    # Audio specifications
    if audio.get("present", False):

        add_check(
            "Audio codec",
            audio.get("codec")
            == QUALITY_STANDARDS["audioCodec"],
            QUALITY_STANDARDS["audioCodec"],
            audio.get("codec"),
        )

        add_check(
            "Audio sample rate",
            audio.get("sampleRate", 0)
            >= QUALITY_STANDARDS[
                "minimumAudioSampleRate"
            ],
            QUALITY_STANDARDS[
                "minimumAudioSampleRate"
            ],
            audio.get("sampleRate", 0),
        )

        add_check(
            "Audio channels",
            audio.get("channels", 0) in (1, 2),
            "Mono or stereo",
            audio.get("channels", 0),
        )

    # Media integrity
    if require_integrity:

        integrity = report.get("integrity", {})

        add_check(
            "Media integrity",
            integrity.get("passed") is True,
            True,
            integrity.get("passed"),
        )

    # Collect failed checks
    failed_checks = [
        check
        for check in checks
        if not check["passed"]
    ]

    # Return final evaluation
    return {
        "passed": not failed_checks,
        "totalChecks": len(checks),
        "passedChecks": (
            len(checks) - len(failed_checks)
        ),
        "failedChecks": len(failed_checks),
        "checks": checks,
    }
