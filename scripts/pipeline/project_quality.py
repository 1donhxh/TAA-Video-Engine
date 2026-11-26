
import argparse
import subprocess

from datetime import datetime, timezone
from pathlib import Path

if __package__:
    from .quality_check import (
        inspect_video,
        check_media_integrity,
    )

    from .quality_standards import evaluate_quality

    from .project_manager import (
        get_project_path,
        load_project,
        read_json,
        write_json,
        update_status,
    )

else:
    from quality_check import (
        inspect_video,
        check_media_integrity,
    )

    from quality_standards import evaluate_quality

    from project_manager import (
        get_project_path,
        load_project,
        read_json,
        write_json,
        update_status,
    )


def requires_audio(config: dict) -> bool:

    audio = config["settings"].get(
        "audio", {}
    )

    narration = audio.get("narration", {})
    music = audio.get("music", {})
    sfx = audio.get("soundEffects", {})

    has_narration = any(
        scene.get("recordedNarration") or (scene.get("narration") or "").strip()
        for scene in config["scenes"]
    )

    has_sfx = any(
        scene.get("soundEffects")
        for scene in config["scenes"]
    )

    narration_required = (
        narration.get("enabled", True)
        and narration.get("volume", 1) > 0
        and has_narration
    )

    music_required = (
        music.get("enabled", True)
        and music.get("volume", 0.12) > 0
        and bool(music.get("src"))
    )

    sfx_required = (
        sfx.get("enabled", True)
        and has_sfx
    )

    return bool(
        narration_required
        or music_required
        or sfx_required
    )


def check_project(
    project_id: str,
    full_integrity: bool = True,
) -> dict:

    project_path = get_project_path(project_id)

    metadata = load_project(project_id)

    config = read_json(
        project_path / "config.json"
    )

    try:

        last_render = metadata.get("lastRender")

        if not last_render:

            raise ValueError(
                "Project has no recorded render."
            )

        video_path = Path(
            last_render["file"]
        ).resolve()

        exports_path = (
            project_path / "exports"
        ).resolve()

        if not video_path.is_relative_to(
            exports_path
        ):

            raise ValueError(
                "Recorded video is outside "
                "the project exports directory."
            )

        render_details = last_render.get(
            "details", {}
        )

        scale = render_details.get(
            "scale", 1.0
        )

        settings = config["settings"]

        expected_width = round(
            settings["width"] * scale
        )

        expected_height = round(
            settings["height"] * scale
        )

        print("\nINSPECTING VIDEO")
        print(f"Project: {project_id}")
        print(f"Video: {video_path.name}")

        inspection = inspect_video(video_path)

        if full_integrity:

            print(
                "Performing media integrity check..."
            )

            inspection["integrity"] = (
                check_media_integrity(video_path)
            )

        evaluation = evaluate_quality(
            report=inspection,
            expected_width=expected_width,
            expected_height=expected_height,
            expected_fps=settings["fps"],
            require_audio=requires_audio(config),
            require_integrity=full_integrity,
        )

        timestamp = datetime.now(
            timezone.utc
        )

        report = {
            "projectId": project_id,
            "checkedAt": timestamp.isoformat(),
            "integrityPerformed": full_integrity,
            "inspection": inspection,
            "evaluation": evaluation,
        }

        report_path = (
            project_path
            / "reports"
            / (
                "quality_"
                + timestamp.strftime(
                    "%Y%m%d_%H%M%S_%f"
                )
                + ".json"
            )
        )

        write_json(report_path, report)

        print("\nQUALITY CHECK RESULTS\n")

        for check in evaluation["checks"]:

            status = (
                "PASS"
                if check["passed"]
                else "FAIL"
            )

            print(
                f"[{status}] {check['name']}"
            )

            if not check["passed"]:

                print(
                    f"  Expected: "
                    f"{check['expected']}"
                )

                print(
                    f"  Actual: "
                    f"{check['actual']}"
                )

        print(
            f"\nPassed: "
            f"{evaluation['passedChecks']}"
            f"/{evaluation['totalChecks']}"
        )

        print(f"Report: {report_path}")

        if evaluation["passed"]:

            if full_integrity:

                update_status(
                    project_id,
                    "quality-checked",
                    f"Quality report: {report_path.name}",
                )

                print("\nQUALITY CHECK PASSED")

            else:

                print(
                    "\nPRELIMINARY CHECK PASSED"
                )

                print(
                    "Full integrity check still required."
                )

        else:

            update_status(
                project_id,
                "failed",
                "Video failed quality standards.",
            )

            print("\nQUALITY CHECK FAILED")

        return report

    except Exception as error:

        update_status(
            project_id,
            "failed",
            str(error),
        )

        raise


def main() -> None:

    parser = argparse.ArgumentParser(
        description="Project Quality Control"
    )

    parser.add_argument("project_id")

    parser.add_argument(
        "--quick",
        action="store_true",
        help="Skip full media decoding.",
    )

    args = parser.parse_args()

    try:

        report = check_project(
            args.project_id,
            full_integrity=not args.quick,
        )

        if not report["evaluation"]["passed"]:

            raise SystemExit(1)

    except (
        OSError,
        ValueError,
        RuntimeError,
        subprocess.TimeoutExpired,
    ) as error:

        print(f"\nQUALITY ERROR: {error}")

        raise SystemExit(1)


if __name__ == "__main__":
    main()
