
import argparse
import json
import re

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

if __package__:
    from .validator import load_config, validate_file
    from .asset_validator import is_studio_project
else:
    from validator import load_config, validate_file
    from asset_validator import is_studio_project


ROOT = Path(__file__).resolve().parents[2]

PROJECTS_ROOT = ROOT / "projects"

ID_PATTERN = re.compile(r"^[a-zA-Z0-9_-]+$")

VALID_STATUSES = {
    "draft",
    "validated",
    "narration-ready",
    "rendering",
    "rendered",
    "quality-checked",
    "completed",
    "failed",
}


def current_timestamp() -> str:
    return datetime.now(timezone.utc).isoformat()


def validate_project_id(project_id: str) -> None:

    if (
        not isinstance(project_id, str)
        or not ID_PATTERN.fullmatch(project_id)
    ):
        raise ValueError(
            "Invalid project ID. Use letters, numbers, "
            "hyphens and underscores only."
        )

    reserved = {
        "CON", "PRN", "AUX", "NUL",
        *(f"COM{i}" for i in range(1, 10)),
        *(f"LPT{i}" for i in range(1, 10)),
    }

    if project_id.upper() in reserved:
        raise ValueError("Reserved project ID.")


def get_project_path(project_id: str) -> Path:

    validate_project_id(project_id)

    root = PROJECTS_ROOT.resolve()
    path = (root / project_id).resolve()

    if not path.is_relative_to(root):
        raise ValueError("Invalid project directory.")

    return path


def write_json(
    path: Path,
    data: dict,
) -> None:

    path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    temporary_path = path.with_suffix(
        path.suffix + ".tmp"
    )

    temporary_path.write_text(
        json.dumps(
            data,
            indent=2,
            ensure_ascii=False,
            allow_nan=False,
        ),
        encoding="utf-8",
    )

    temporary_path.replace(path)


def read_json(path: Path) -> dict:

    with path.open(
        "r",
        encoding="utf-8-sig",
    ) as file:

        data = json.load(file)

    if not isinstance(data, dict):
        raise ValueError(
            f"Expected a JSON object: {path}"
        )

    return data


def create_project(
    config_path: str | Path,
) -> Path:

    config_path = Path(config_path)

    errors = validate_file(config_path)

    if errors:
        raise ValueError(
            "Invalid video configuration:\n"
            + "\n".join(errors)
        )

    config = load_config(config_path)

    project_id = config["id"]

    project_path = get_project_path(project_id)

    if project_path.exists():
        raise FileExistsError(
            f"Project already exists: {project_id}"
        )

    project_path.mkdir(
        parents=True,
        exist_ok=False,
    )

    (project_path / "exports").mkdir()
    (project_path / "reports").mkdir()

    timestamp = current_timestamp()

    metadata = {
        "id": project_id,
        "title": config["title"],
        "version": config["version"],
        "status": "validated",
        "createdAt": timestamp,
        "updatedAt": timestamp,
        "renderCount": 0,
        "lastRender": None,
        "lastError": None,
        "history": [
            {
                "status": "validated",
                "timestamp": timestamp,
                "message": "Project created and validated.",
            }
        ],
    }

    write_json(
        project_path / "config.json",
        config,
    )

    write_json(
        project_path / "metadata.json",
        metadata,
    )

    return project_path


def load_project(
    project_id: str,
) -> dict:

    project_path = get_project_path(project_id)

    if not project_path.is_dir():
        raise FileNotFoundError(
            f"Project not found: {project_id}"
        )

    return read_json(
        project_path / "metadata.json"
    )


def update_status(
    project_id: str,
    status: str,
    message: str | None = None,
) -> dict:

    if status not in VALID_STATUSES:
        raise ValueError(
            f"Unsupported project status: {status}"
        )

    project_path = get_project_path(project_id)

    metadata = load_project(project_id)

    timestamp = current_timestamp()

    metadata["status"] = status
    metadata["updatedAt"] = timestamp

    if status == "failed":
        metadata["lastError"] = message

    elif status == "completed":
        metadata["lastError"] = None

    metadata.setdefault("history", []).append(
        {
            "status": status,
            "timestamp": timestamp,
            "message": message,
        }
    )

    write_json(
        project_path / "metadata.json",
        metadata,
    )

    return metadata


def list_projects() -> list[dict]:

    if not PROJECTS_ROOT.exists():
        return []

    projects = []

    for path in PROJECTS_ROOT.iterdir():

        if not path.is_dir():
            continue

        metadata_path = path / "metadata.json"

        if not metadata_path.is_file():
            continue

        try:
            projects.append(
                read_json(metadata_path)
            )

        except (OSError, ValueError) as error:
            print(
                f"Warning: Could not read "
                f"{path.name}: {error}"
            )

    return sorted(
        projects,
        key=lambda item: item.get("updatedAt", ""),
        reverse=True,
    )


def record_render(
    project_id: str,
    output_path: str | Path,
    details: dict[str, Any] | None = None,
) -> dict:

    project_path = get_project_path(project_id)

    output_path = Path(output_path).resolve()

    if not output_path.is_file():
        raise FileNotFoundError(
            f"Rendered video not found: {output_path}"
        )

    metadata = load_project(project_id)

    timestamp = current_timestamp()

    metadata["renderCount"] = (
        metadata.get("renderCount", 0) + 1
    )

    metadata["lastRender"] = {
        "file": str(output_path),
        "timestamp": timestamp,
        "sizeBytes": output_path.stat().st_size,
        "details": details or {},
    }

    metadata["updatedAt"] = timestamp
    metadata["status"] = "rendered"

    metadata.setdefault("history", []).append(
        {
            "status": "rendered",
            "timestamp": timestamp,
            "message": str(output_path),
        }
    )

    write_json(
        project_path / "metadata.json",
        metadata,
    )

    return metadata


def ensure_project(
    config_path: str | Path,
) -> Path:

    errors = validate_file(config_path)

    if errors:
        raise ValueError(
            "Invalid configuration:\n"
            + "\n".join(errors)
        )

    config = load_config(config_path)

    project_id = config["id"]
    project_path = get_project_path(project_id)

    if not project_path.exists():
        return create_project(config_path)

    existing_config = read_json(
        project_path / "config.json"
    )

    if existing_config != config:
        raise ValueError(
            f"Project '{project_id}' already exists "
            "with a different configuration. "
            "Use a new project ID or update the "
            "existing project configuration."
        )

    load_project(project_id)

    return project_path


def prepare_props(
    project_id: str,
    audio_manifest: dict | None = None,
) -> Path:

    project_path = get_project_path(project_id)

    config_path = project_path / "config.json"

    errors = validate_file(config_path)

    if errors:
        raise ValueError(
            "Invalid project configuration:\n"
            + "\n".join(errors)
        )

    config = load_config(config_path)

    if config["id"] != project_id:
        raise ValueError(
            "Project ID does not match configuration."
        )

    props = {
        "config": config,
    }
    if is_studio_project(config):
        props["preserveSceneTiming"] = True

    if audio_manifest is not None:

        if __package__:
            from .manifest_validator import validate_manifest
        else:
            from manifest_validator import validate_manifest

        errors = validate_manifest(
            config,
            audio_manifest,
        )

        if errors:
            raise ValueError(
                "Invalid narration manifest:\n"
                + "\n".join(errors)
            )

        props["audioManifest"] = audio_manifest

    props_path = project_path / "props.json"

    write_json(props_path, props)

    return props_path


def main() -> None:

    parser = argparse.ArgumentParser(
        description="The Animated Answer Project Manager"
    )

    commands = parser.add_subparsers(
        dest="command",
        required=True,
    )

    create_parser = commands.add_parser("create")

    create_parser.add_argument("config")

    commands.add_parser("list")

    info_parser = commands.add_parser("info")

    info_parser.add_argument("project_id")

    status_parser = commands.add_parser("status")

    status_parser.add_argument("project_id")

    status_parser.add_argument(
        "status",
        choices=sorted(VALID_STATUSES),
    )

    status_parser.add_argument(
        "--message",
        default=None,
    )

    args = parser.parse_args()

    try:

        if args.command == "create":

            path = create_project(args.config)

            print("\nPROJECT CREATED")
            print(f"Location: {path}")

        elif args.command == "list":

            projects = list_projects()

            print("\nVIDEO PROJECTS\n")

            if not projects:
                print("No projects found.")

            for project in projects:

                print(
                    f"{project['id']} | "
                    f"{project['title']} | "
                    f"{project['status']}"
                )

            print(
                f"\nTotal projects: {len(projects)}"
            )

        elif args.command == "info":

            metadata = load_project(
                args.project_id
            )

            print(
                json.dumps(
                    metadata,
                    indent=2,
                    ensure_ascii=False,
                )
            )

        elif args.command == "status":

            metadata = update_status(
                args.project_id,
                args.status,
                args.message,
            )

            print("\nSTATUS UPDATED")

            print(
                f"{metadata['id']}: "
                f"{metadata['status']}"
            )

    except (OSError, ValueError) as error:

        print(f"\nPROJECT ERROR: {error}")

        raise SystemExit(1)


if __name__ == "__main__":
    main()
