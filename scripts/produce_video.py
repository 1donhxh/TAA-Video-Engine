
import argparse
import subprocess
import sys
import time

from datetime import datetime, timezone
from pathlib import Path
from collections.abc import Callable

from pipeline.validator import (
    validate_file,
    load_config,
    needs_generated_narration,
)

from pipeline.project_manager import (
    ensure_project,
    update_status,
    write_json,
)

from pipeline.manifest_validator import (
    validate_manifest_file,
)

from pipeline.export_profiles import (
    get_export_profile,
    EXPORT_PROFILES,
    DEFAULT_PROFILE,
)

from pipeline.renderer import render_project

from pipeline.project_quality import check_project


ROOT = Path(__file__).resolve().parents[1]


def requires_narration(config: dict) -> bool:

    audio = config["settings"].get("audio", {})

    narration = audio.get("narration", {})

    if not narration.get("enabled", True):
        return False

    return any(needs_generated_narration(scene) for scene in config["scenes"])


def generate_narration(config_path: Path) -> None:

    script = ROOT / "scripts" / "generate_narration.py"

    if not script.is_file():
        raise FileNotFoundError(
            f"Narration generator not found: {script}"
        )

    command = [
        sys.executable,
        str(script),
        str(config_path),
    ]

    result = subprocess.run(
        command,
        cwd=ROOT,
        check=False,
    )

    if result.returncode != 0:
        raise RuntimeError(
            "Narration generation failed with "
            f"exit code {result.returncode}."
        )


def produce_video(
    config_path: str | Path,
    profile: str = DEFAULT_PROFILE,
    skip_narration: bool = False,
    *,
    on_quality_report: Callable[[dict], None] | None = None,
) -> Path:

    started_at = datetime.now(timezone.utc)
    started_timer = time.perf_counter()

    config_path = Path(config_path).resolve()

    selected_profile = get_export_profile(profile)

    project_id = None
    project_path = None
    output_path = None
    current_stage = "validation"

    stages = []

    def start_stage(name: str):

        print("\n" + "=" * 60)
        print(name.upper())
        print("=" * 60)

        return time.perf_counter()

    def finish_stage(
        name: str,
        stage_timer: float,
        status: str = "passed",
        message: str | None = None,
    ):

        duration = round(
            time.perf_counter() - stage_timer,
            3,
        )

        stages.append({
            "name": name,
            "status": status,
            "durationSeconds": duration,
            "message": message,
        })

        print(
            f"[{status.upper()}] "
            f"{name}: {duration:.2f}s"
        )

    def save_report(
        status: str,
        error: str | None = None,
    ):

        if project_path is None:
            return

        finished_at = datetime.now(timezone.utc)

        report = {
            "projectId": project_id,
            "profile": selected_profile.name,
            "status": status,
            "startedAt": started_at.isoformat(),
            "finishedAt": finished_at.isoformat(),
            "durationSeconds": round(
                time.perf_counter() - started_timer,
                3,
            ),
            "output": (
                str(output_path)
                if output_path is not None
                else None
            ),
            "stages": stages,
            "error": error,
        }

        timestamp = finished_at.strftime(
            "%Y%m%d_%H%M%S_%f"
        )

        report_path = (
            project_path
            / "reports"
            / f"production_{timestamp}.json"
        )

        write_json(report_path, report)

        print(f"\nProduction report: {report_path}")

    print("\nTHE ANIMATED ANSWER")
    print("AUTOMATED VIDEO PRODUCTION")
    print(f"Configuration: {config_path}")
    print(f"Profile: {selected_profile.name}")

    try:

        # Stage 1: Validate configuration

        current_stage = "validation"

        timer = start_stage(current_stage)

        errors = validate_file(config_path)

        if errors:
            raise ValueError(
                "Configuration validation failed:\n"
                + "\n".join(errors)
            )

        config = load_config(config_path)

        finish_stage(current_stage, timer)

        # Stage 2: Create or reuse project

        current_stage = "project preparation"

        timer = start_stage(current_stage)

        project_path = ensure_project(config_path)

        project_id = config["id"]

        project_config = (
            project_path / "config.json"
        )

        update_status(
            project_id,
            "validated",
            "Production configuration validated.",
        )

        finish_stage(current_stage, timer)

        # Stage 3: Prepare narration

        current_stage = "narration"

        timer = start_stage(current_stage)

        if not requires_narration(config):

            finish_stage(
                current_stage,
                timer,
                status="skipped",
                message="Narration not required.",
            )

        else:

            manifest_errors = validate_manifest_file(
                project_config
            )

            if not manifest_errors:

                print("Reusing existing valid narration.")

                finish_stage(
                    current_stage,
                    timer,
                    status="reused",
                    message="Existing narration is valid.",
                )

            elif skip_narration:

                raise ValueError(
                    "Cannot skip narration because "
                    "existing narration is invalid:\n"
                    + "\n".join(manifest_errors)
                )

            else:

                print("Generating required narration...")

                generate_narration(project_config)

                manifest_errors = validate_manifest_file(
                    project_config
                )

                if manifest_errors:
                    raise ValueError(
                        "Narration validation failed:\n"
                        + "\n".join(manifest_errors)
                    )

                finish_stage(
                    current_stage,
                    timer,
                )

            update_status(
                project_id,
                "narration-ready",
                "Narration validated.",
            )

        # Stage 4: Render video

        current_stage = "rendering"

        timer = start_stage(current_stage)

        output_path = render_project(
            project_id=project_id,
            profile=selected_profile.name,
        )

        finish_stage(current_stage, timer)

        # Stage 5: Quality control

        current_stage = "quality control"

        timer = start_stage(current_stage)

        quality_report = check_project(
            project_id,
            full_integrity=True,
        )
        if on_quality_report is not None:
            on_quality_report(quality_report)

        if not quality_report["evaluation"]["passed"]:

            raise RuntimeError(
                "Export failed automated quality checks."
            )

        finish_stage(current_stage, timer)

        # Stage 6: Finalize production

        current_stage = "finalization"

        timer = start_stage(current_stage)

        finish_stage(current_stage, timer)

        save_report("completed")

        update_status(
            project_id,
            "completed",
            "Production and quality checks completed.",
        )

        total_duration = (
            time.perf_counter() - started_timer
        )

        print("\n" + "=" * 60)
        print("PRODUCTION COMPLETE")
        print("=" * 60)

        print(f"Project: {project_id}")
        print(f"Profile: {selected_profile.name}")
        print(f"Output: {output_path}")

        print(
            f"Production time: "
            f"{total_duration / 60:.2f} minutes"
        )

        print("Ready for manual review.")

        return output_path

    except (Exception, KeyboardInterrupt) as error:

        message = (
            "Production interrupted by user."
            if isinstance(error, KeyboardInterrupt)
            else str(error)
        )

        stages.append({
            "name": current_stage,
            "status": "failed",
            "message": message,
        })

        if project_id is not None:

            update_status(
                project_id,
                "failed",
                message,
            )

        save_report(
            "failed",
            error=message,
        )

        raise


def main() -> None:

    parser = argparse.ArgumentParser(
        description=(
            "The Animated Answer "
            "Automated Video Production Engine"
        )
    )

    parser.add_argument(
        "config",
        help="Path to the video JSON configuration.",
    )

    parser.add_argument(
        "--profile",
        choices=list(EXPORT_PROFILES.keys()),
        default=DEFAULT_PROFILE,
        help="Video export profile.",
    )

    parser.add_argument(
        "--skip-narration",
        action="store_true",
        help=(
            "Reuse existing valid narration "
            "without generating new audio."
        ),
    )

    args = parser.parse_args()

    try:

        produce_video(
            config_path=args.config,
            profile=args.profile,
            skip_narration=args.skip_narration,
        )

    except KeyboardInterrupt:

        print("\nProduction interrupted.")

        raise SystemExit(130)

    except Exception as error:

        print(f"\nPRODUCTION FAILED: {error}")

        raise SystemExit(1)


if __name__ == "__main__":
    main()
