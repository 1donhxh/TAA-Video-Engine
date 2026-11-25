
import argparse
import shutil
import subprocess

from datetime import datetime, timezone
from pathlib import Path

if __package__:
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
else:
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
    concurrency: int = DEFAULT_CONCURRENCY,
    scale: float = 1.0,
) -> Path:

    if type(concurrency) is not int or concurrency < 1:
        raise ValueError(
            "Concurrency must be a positive integer."
        )

    if scale not in (1.0, 1.5, 2.0):
        raise ValueError(
            "Supported scales are 1, 1.5 and 2."
        )

    project_path = get_project_path(project_id)

    load_project(project_id)

    config_path = project_path / "config.json"

    config = read_json(config_path)

    try:

        # Validate configuration and narration
        errors = validate_manifest_file(config_path)

        if errors:
            raise ValueError(
                "Production validation failed:\n"
                + "\n".join(errors)
            )

        audio_settings = config["settings"].get(
            "audio", {}
        )

        narration_enabled = audio_settings.get(
            "narration", {}
        ).get("enabled", True)

        has_narration = any(
            isinstance(scene.get("narration"), str)
            and scene["narration"].strip()
            for scene in config["scenes"]
        )

        manifest = None

        if narration_enabled and has_narration:

            manifest = load_manifest(
                get_manifest_path(project_id)
            )

        # Prepare Remotion input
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

        output_path = (
            exports_path
            / f"{project_id}_{timestamp}.mp4"
        )

        log_path = (
            reports_path
            / f"render_{timestamp}.log"
        )

        # Build the render command
        command = [
            *get_remotion_command(),
            "render",
            "DynamicVideo",
            str(output_path),
            f"--props={props_path}",
            f"--concurrency={concurrency}",
            f"--codec={DEFAULT_CODEC}",
            f"--scale={scale}",
        ]

        update_status(
            project_id,
            "rendering",
            "Remotion rendering started.",
        )

        print("\nSTARTING RENDER")
        print(f"Project: {project_id}")
        print(f"Title: {config['title']}")
        print(f"Concurrency: {concurrency}")
        print(f"Scale: {scale}")
        print(f"Output: {output_path}")
        print(f"Log: {log_path}\n")

        # Execute Remotion and capture output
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

                    print(line, end="", flush=True)

                    log_file.write(line)
                    log_file.flush()

                exit_code = process.wait()

        if exit_code != 0:

            raise RuntimeError(
                f"Remotion exited with code {exit_code}. "
                f"See log: {log_path}"
            )

        # Confirm output exists
        if (
            not output_path.is_file()
            or output_path.stat().st_size == 0
        ):
            raise RuntimeError(
                "Render finished without a valid output file."
            )

        # Record successful render
        record_render(
            project_id,
            output_path,
            {
                "codec": DEFAULT_CODEC,
                "concurrency": concurrency,
                "scale": scale,
                "log": str(log_path),
            },
        )

        print("\nRENDER COMPLETE")
        print(f"Video: {output_path}")

        size_mb = (
            output_path.stat().st_size
            / (1024 * 1024)
        )

        print(f"File size: {size_mb:.2f} MB")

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
        "project_id",
        help="Registered video project ID.",
    )

    parser.add_argument(
        "--concurrency",
        type=int,
        default=DEFAULT_CONCURRENCY,
    )

    parser.add_argument(
        "--scale",
        type=float,
        default=1.0,
    )

    args = parser.parse_args()

    try:

        render_project(
            args.project_id,
            concurrency=args.concurrency,
            scale=args.scale,
        )

    except KeyboardInterrupt:

        print("\nRENDER CANCELLED")

        raise SystemExit(130)

    except Exception as error:

        print(f"\nRENDER FAILED: {error}")

        raise SystemExit(1)


if __name__ == "__main__":
    main()
