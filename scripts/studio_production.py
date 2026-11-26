"""Run Studio's offline production job inside its temporary directory."""

import argparse
import shutil
from pathlib import Path

from pipeline.export_profiles import EXPORT_PROFILES
from pipeline import project_manager
from produce_video import produce_video


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("directory", type=Path)
    parser.add_argument("profile", choices=EXPORT_PROFILES)
    args = parser.parse_args()
    directory = args.directory.resolve()
    project_manager.PROJECTS_ROOT = directory / "projects"
    def save_quality_summary(report: dict) -> None:
        checks = report["evaluation"]["checks"]
        project_manager.write_json(directory / "quality.json", {
            "checks": [{"name": check["name"], "passed": check["passed"]} for check in checks],
        })

    video = produce_video(directory / "project.json", profile=args.profile, skip_narration=True,
                          on_quality_report=save_quality_summary)
    shutil.copyfile(video, directory / "video.mp4")


if __name__ == "__main__":
    main()
