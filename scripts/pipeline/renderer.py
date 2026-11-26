
import argparse
import shutil
import subprocess

from datetime import datetime, timezone
from pathlib import Path

if __package__:
    from .asset_validator import is_studio_project
    from .validator import needs_generated_narration
    from .project_manager import (
        get_project_path,
        load_project,
        prepare_props,
        read_json,
        update_status,
        record_render,
    )

    from .manifest_validator import (
        get_manifest_path,
        load_manifest,
        validate_manifest_file,
    )

    from .export_profiles import (
        get_export_profile,
        EXPORT_PROFILES,
    )

else:
    from asset_validator import is_studio_project
    from validator import needs_generated_narration
    from project_manager import (
        get_project_path,
        load_project,
        prepare_props,
        read_json,
        update_status,
        record_render,
    )

    from manifest_validator import (
        get_manifest_path,
        load_manifest,
        validate_manifest_file,
    )

    from export_profiles import (
        get_export_profile,
        EXPORT_PROFILES,
    )


ROOT = Path(__file__).resolve().parents[2]

DEFAULT_CONCURRENCY = 1
DEFAULT_CODEC = "h264"


def get_remotion_command() -> list[str]:

    node = shutil.which("node")

    if not node:
        raise RuntimeError(
            "Node.js was not found in PATH."
        )

    cli = (
        ROOT
        / "node_modules"
        / "@remotion"
        / "cli"
        / "remotion-cli.js"
    )

    if not cli.is_file():
        raise FileNotFoundError(
            f"Remotion CLI not found: {cli}. "
            "Run npm.cmd install."
        )

    return [node, str(cli)]


def render_project(
    project_id: str,
    concurrency: int | None = None,
    scale: float | None = None,
    profile: str | None = None,
) -> Path:

    selected_profile = (
        get_export_profile(profile)
        if profile is not None
        else None
    )

    if concurrency is None:
        concurrency = (
            selected_profile.concurrency
            if selected_profile
            else DEFAULT_CONCURRENCY
        )

    if scale is None:
        scale = (
            selected_profile.scale
            if selected_profile
            else 1.0
        )

    codec = (
        selected_profile.codec
        if selected_profile
        else DEFAULT_CODEC
    )

    extension = (
        selected_profile.extension
        if selected_profile
        else "mp4"
    )

    if type(concurrency) is not int or concurrency < 1:
        raise ValueError(
            "Concurrency must be a positive integer."
        )

    if isinstance(scale, bool) or scale not in (
        1.0, 1.5, 2.0
    ):
        raise ValueError(
            "Scale must be 1.0, 1.5, or 2.0."
        )

    project_path = get_project_path(project_id)

    load_project(project_id)

    config_path = project_path / "config.json"

    config = read_json(config_path)

    try:

        errors = validate_manifest_file(config_path)

        if errors:
            raise ValueError(
                "Production validation failed:\n"
                + "\n".join(errors)
            )

        settings = config["settings"]

        scaled_width = settings["width"] * scale
        scaled_height = settings["height"] * scale

        if (
            scaled_width % 2 != 0
            or scaled_height % 2 != 0
        ):
            raise ValueError(
                "Scaled dimensions must be even integers."
            )

        width = int(scaled_width)
        height = int(scaled_height)

        audio_settings = settings.get("audio", {})

        narration_enabled = (
            audio_settings
            .get("narration", {})
            .get("enabled", True)
        )

        has_narration = any(needs_generated_narration(scene) for scene in config["scenes"])

        manifest = None

        if narration_enabled and has_narration:

            manifest = load_manifest(
                get_manifest_path(project_id)
            )

        props_path = prepare_props(
            project_id,
            manifest,
        )

        exports_path = project_path / "exports"
        reports_path = project_path / "reports"

        exports_path.mkdir(
            parents=True,
            exist_ok=True,
        )

        reports_path.mkdir(
            parents=True,
            exist_ok=True,
        )

        timestamp = datetime.now(
            timezone.utc
        ).strftime("%Y%m%d_%H%M%S_%f")

        profile_name = (
            selected_profile.name
            if selected_profile
            else "custom"
        )

        output_path = exports_path / (
            f"{project_id}_{profile_name}_"
            f"{timestamp}.{extension}"
        )

        log_path = reports_path / (
            f"render_{timestamp}.log"
        )

        command = [
            *get_remotion_command(),
            "render",
            "DynamicVideo",
            str(output_path),
            f"--props={props_path}",
            f"--concurrency={concurrency}",
            f"--codec={codec}",
            f"--scale={scale}",
        ]
        if is_studio_project(config):
            command.append("--disallow-parallel-encoding")

        update_status(
            project_id,
            "rendering",
            f"Rendering with {profile_name} profile.",
        )

        print("\nRENDERING VIDEO")
        print(f"Project: {project_id}")
        print(f"Profile: {profile_name}")
        print(f"Resolution: {width} x {height}")
        print(f"Frame rate: {settings['fps']}")
        print(f"Scale: {scale}")
        print(f"Concurrency: {concurrency}")
        print(f"Codec: {codec}")
        print(f"Output: {output_path}")
        print(f"Log: {log_path}\n")

        with log_path.open(
            "w",
            encoding="utf-8",
        ) as log_file:

            log_file.write(
                subprocess.list2cmdline(command)
                + "\n\n"
            )

            log_file.flush()

            with subprocess.Popen(
                command,
                cwd=ROOT,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                encoding="utf-8",
                errors="replace",
                bufsize=1,
            ) as process:

                if process.stdout is None:
                    raise RuntimeError(
                        "Unable to capture render output."
                    )

                for line in process.stdout:

                    print(
                        line,
                        end="",
                        flush=True,
                    )

                    log_file.write(line)
                    log_file.flush()

                exit_code = process.wait()

        if exit_code != 0:

            raise RuntimeError(
                f"Remotion exited with code "
                f"{exit_code}. See log: {log_path}"
            )

        if (
            not output_path.is_file()
            or output_path.stat().st_size == 0
        ):
            raise RuntimeError(
                "Render finished without "
                "a valid output file."
            )

        record_render(
            project_id,
            output_path,
            {
                "profile": profile_name,
                "codec": codec,
                "concurrency": concurrency,
                "scale": scale,
                "width": width,
                "height": height,
                "fps": settings["fps"],
                "log": str(log_path),
            },
        )

        size_mb = (
            output_path.stat().st_size
            / (1024 * 1024)
        )

        print("\nRENDER COMPLETE")
        print(f"Profile: {profile_name}")
        print(f"Resolution: {width} x {height}")
        print(f"File size: {size_mb:.2f} MB")
        print(f"Output: {output_path}")

        return output_path

    except KeyboardInterrupt:

        update_status(
            project_id,
            "failed",
            "Rendering interrupted by user.",
        )

        raise

    except Exception as error:

        update_status(
            project_id,
            "failed",
            str(error),
        )

        raise


def main() -> None:

    parser = argparse.ArgumentParser(
        description="The Animated Answer Renderer"
    )

    parser.add_argument(
        "project_id"
    )

    parser.add_argument(
        "--profile",
        choices=list(EXPORT_PROFILES.keys()),
        default=None,
        help="Named export profile.",
    )

    parser.add_argument(
        "--concurrency",
        type=int,
        default=None,
        help="Override rendering concurrency.",
    )

    parser.add_argument(
        "--scale",
        type=float,
        default=None,
        help="Override rendering scale.",
    )

    args = parser.parse_args()

    try:

        render_project(
            project_id=args.project_id,
            concurrency=args.concurrency,
            scale=args.scale,
            profile=args.profile,
        )

    except KeyboardInterrupt:

        print("\nRendering interrupted.")

        raise SystemExit(130)

    except Exception as error:

        print(f"\nRENDER FAILED: {error}")

        raise SystemExit(1)


if __name__ == "__main__":
    main()
