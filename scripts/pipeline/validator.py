
import json
import math
import re
from pathlib import Path
from typing import Any
if __package__:
    from .asset_validator import validate_assets
    from .embedded_media import PROJECT_LIMIT
    from .property_validator import validate_properties
else:
    from asset_validator import validate_assets
    from embedded_media import PROJECT_LIMIT
    from property_validator import validate_properties


ROOT = Path(__file__).resolve().parents[2]
PUBLIC_DIR = ROOT / "public"

VALID_ELEMENT_TYPES = {
    "video",
    "text",
    "counter",
    "mascot",
    "image",
    "shape",
    "credit-card",
    "bar-chart",
    "pie-chart",
    "line-chart",
    "progress-bar",
}

VALID_BACKGROUND_TYPES = {"grid", "solid"}

ID_PATTERN = re.compile(r"^[a-zA-Z0-9_-]+$")


def is_number(value: Any) -> bool:
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
    )


def valid_id(value: Any) -> bool:
    return (
        isinstance(value, str)
        and ID_PATTERN.fullmatch(value) is not None
    )


def needs_generated_narration(scene: dict) -> bool:
    narration = scene.get("narration")
    return not scene.get("recordedNarration") and isinstance(narration, str) and bool(narration.strip())


def load_config(path: str | Path) -> dict:
    path = Path(path)

    if not path.is_file():
        raise FileNotFoundError(
            f"Configuration not found: {path}"
        )

    with path.open("rb") as file:
        raw = file.read(PROJECT_LIMIT + 1)
    if len(raw) > PROJECT_LIMIT:
        raise ValueError("Project JSON exceeds the 128 MiB limit.")
    config = json.loads(raw.decode("utf-8-sig"))

    if not isinstance(config, dict):
        raise ValueError(
            "Video configuration must be a JSON object."
        )

    if config.get("format") == "taa-studio-project-backup":
        if type(config.get("version")) is not int or config["version"] != 1:
            raise ValueError("Unsupported Studio backup version.")
        project = config.get("project")
        video = project.get("config") if isinstance(project, dict) else None
        if not isinstance(video, dict) or project.get("id") != video.get("id") or project.get("name") != video.get("title"):
            raise ValueError("Invalid Studio backup project details.")
        config = {**video, "preserveSceneTiming": True}

    return config


def validate_config(config: dict) -> list[str]:
    errors: list[str] = []

    # Validate video identity
    if not valid_id(config.get("id")):
        errors.append("Video ID is missing or invalid.")

    for field in ("title", "version"):
        value = config.get(field)

        if not isinstance(value, str) or not value.strip():
            errors.append(
                f"Video {field} is missing or invalid."
            )

    # Validate video settings
    settings = config.get("settings")

    if not isinstance(settings, dict):
        errors.append("Video settings must be an object.")
    else:
        for field in ("width", "height", "fps"):
            value = settings.get(field)

            if type(value) is not int or value <= 0:
                errors.append(
                    f"Settings.{field} must be a positive integer."
                )

        for field in ("width", "height"):
            value = settings.get(field)

            if type(value) is int and value % 2 != 0:
                errors.append(
                    f"Settings.{field} must be even for H.264 export."
                )

        background = settings.get("background")

        if not isinstance(background, dict):
            errors.append("Background settings are required.")
        elif background.get("type") not in VALID_BACKGROUND_TYPES:
            errors.append("Unsupported background type.")

    # Validate scenes
    scenes = config.get("scenes")

    if not isinstance(scenes, list) or not scenes:
        errors.append(
            "Video must contain at least one scene."
        )
        return errors

    scene_ids = set()

    for index, scene in enumerate(scenes, start=1):
        label = f"Scene {index}"

        if not isinstance(scene, dict):
            errors.append(f"{label} must be an object.")
            continue

        scene_id = scene.get("id")

        if not valid_id(scene_id):
            errors.append(f"{label}: Invalid scene ID.")
        elif scene_id in scene_ids:
            errors.append(
                f"{label}: Duplicate scene ID '{scene_id}'."
            )
        else:
            scene_ids.add(scene_id)

        name = scene.get("name")

        if not isinstance(name, str) or not name.strip():
            errors.append(f"{label}: Missing scene name.")

        duration = scene.get("durationInSeconds")

        if not is_number(duration) or duration <= 0:
            errors.append(
                f"{label}: Duration must be greater than zero."
            )

        narration = scene.get("narration")

        if narration is not None and not isinstance(narration, str):
            errors.append(
                f"{label}: Narration must be a string."
            )

        # Validate scene elements
        elements = scene.get("elements")

        if not isinstance(elements, list):
            errors.append(
                f"{label}: Elements must be a list."
            )
            continue

        element_ids = set()

        for element_index, element in enumerate(
            elements, start=1
        ):
            element_label = (
                f"{label}, element {element_index}"
            )

            if not isinstance(element, dict):
                errors.append(
                    f"{element_label}: Must be an object."
                )
                continue

            element_id = element.get("id")

            if not valid_id(element_id):
                errors.append(
                    f"{element_label}: Invalid element ID."
                )
            elif element_id in element_ids:
                errors.append(
                    f"{element_label}: Duplicate ID "
                    f"'{element_id}'."
                )
            else:
                element_ids.add(element_id)

            element_type = element.get("type")

            if (
                not isinstance(element_type, str)
                or element_type not in VALID_ELEMENT_TYPES
            ):
                errors.append(
                    f"{element_label}: Unsupported type "
                    f"'{element_type}'."
                )

            position = element.get("position")

            if not isinstance(position, dict):
                errors.append(
                    f"{element_label}: Position is required."
                )
            else:
                for axis in ("x", "y"):
                    value = position.get(axis)

                    if (
                        not is_number(value)
                        or not 0 <= value <= 100
                    ):
                        errors.append(
                            f"{element_label}: Position {axis} "
                            "must be between 0 and 100."
                        )

            start = element.get("start", 0)

            if not is_number(start) or start < 0:
                errors.append(
                    f"{element_label}: Invalid start frame."
                )

            if "duration" in element:
                element_duration = element["duration"]

                if (
                    not is_number(element_duration)
                    or element_duration <= 0
                ):
                    errors.append(
                        f"{element_label}: Invalid animation duration."
                    )

            if element_type == "text":
                text = element.get("text")

                if not isinstance(text, str) or not text.strip():
                    errors.append(
                        f"{element_label}: Missing text."
                    )

            if element_type == "counter":
                if not is_number(element.get("to")):
                    errors.append(
                        f"{element_label}: Invalid counter target."
                    )

    return errors


def validate_file(path: str | Path) -> list[str]:
    try:
        config = load_config(path)

        errors = validate_config(config)

        if errors:
            return errors

        errors.extend(validate_properties(config))
        errors.extend(validate_assets(config))

        return errors

    except (
        OSError,
        ValueError,
        UnicodeError,
    ) as error:
        return [str(error)]


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="Validate a video configuration."
    )

    parser.add_argument(
        "config",
        help="Path to the video JSON file.",
    )

    args = parser.parse_args()

    errors = validate_file(args.config)

    if errors:
        print("\nVALIDATION FAILED\n")

        for index, error in enumerate(errors, start=1):
            print(f"{index}. {error}")

        print(f"\nTotal errors: {len(errors)}")
        raise SystemExit(1)

    print("\nVALIDATION PASSED")
    print("Video configuration is valid.")
    raise SystemExit(0)
