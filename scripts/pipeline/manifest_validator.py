
import argparse
import json
import math
from pathlib import Path
from typing import Any

if __package__:
    from .asset_validator import (
        validate_asset,
        AUDIO_EXTENSIONS,
    )
    from .validator import load_config, validate_file
else:
    from asset_validator import (
        validate_asset,
        AUDIO_EXTENSIONS,
    )
    from validator import load_config, validate_file


ROOT = Path(__file__).resolve().parents[2]

NARRATION_ROOT = ROOT / "public" / "audio" / "narration"


def get_manifest_path(video_id: str) -> Path:
    return NARRATION_ROOT / video_id / "manifest.json"


def load_manifest(path: str | Path) -> dict:
    path = Path(path)

    if not path.is_file():
        raise FileNotFoundError(
            f"Narration manifest not found: {path}"
        )

    with path.open("r", encoding="utf-8-sig") as file:
        manifest = json.load(file)

    if not isinstance(manifest, dict):
        raise ValueError(
            "Narration manifest must be a JSON object."
        )

    return manifest


def valid_duration(value: Any) -> bool:
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
        and value > 0
    )


def validate_manifest(
    config: dict,
    manifest: dict,
) -> list[str]:

    errors: list[str] = []

    video_id = config["id"]

    # Check video identity
    if manifest.get("videoId") != video_id:
        errors.append(
            "Manifest video ID does not match configuration."
        )

    provider = manifest.get("provider")

    if not isinstance(provider, str) or not provider.strip():
        errors.append(
            "Manifest narration provider is missing."
        )

    manifest_scenes = manifest.get("scenes")

    if not isinstance(manifest_scenes, list):
        return errors + [
            "Manifest scenes must be a list."
        ]

    # Index narration entries by scene ID
    audio_entries = {}

    for entry in manifest_scenes:

        if not isinstance(entry, dict):
            errors.append(
                "Invalid narration manifest entry."
            )
            continue

        scene_id = entry.get("sceneId")

        if not isinstance(scene_id, str) or not scene_id:
            errors.append(
                "Manifest entry has an invalid scene ID."
            )
            continue

        if scene_id in audio_entries:
            errors.append(
                f"Duplicate narration entry: {scene_id}"
            )
            continue

        audio_entries[scene_id] = entry

    # Identify scenes that require narration
    expected_scenes = {}

    for scene in config["scenes"]:

        narration = scene.get("narration", "")

        if isinstance(narration, str) and narration.strip():
            expected_scenes[scene["id"]] = scene

    # Validate each required narration entry
    for scene_id, scene in expected_scenes.items():

        label = f"Scene {scene_id}"

        entry = audio_entries.get(scene_id)

        if entry is None:
            errors.append(
                f"{label}: Narration is missing."
            )
            continue

        # Detect outdated narration
        expected_text = scene["narration"].strip()

        if entry.get("narration") != expected_text:
            errors.append(
                f"{label}: Narration is outdated. "
                "Regeneration required."
            )

        # Validate audio duration
        if not valid_duration(entry.get("audioDuration")):
            errors.append(
                f"{label}: Invalid audio duration."
            )

        # Validate narration audio file
        errors.extend(
            validate_asset(
                entry.get("audio"),
                f"{label}, narration audio",
                AUDIO_EXTENSIONS,
            )
        )

        # Determine whether captions are enabled
        global_captions = config["settings"].get(
            "captions", {}
        )

        scene_captions = scene.get("captions", {})

        if not isinstance(global_captions, dict):
            errors.append(
                "Global caption settings must be an object."
            )
            global_captions = {}

        if not isinstance(scene_captions, dict):
            errors.append(
                f"{label}: Invalid caption settings."
            )
            scene_captions = {}

        caption_settings = {
            "enabled": True,
            **global_captions,
            **scene_captions,
        }

        timestamps = entry.get("timestamps")

        if caption_settings["enabled"] or timestamps:
            errors.extend(
                validate_asset(
                    timestamps,
                    f"{label}, caption timestamps",
                    {".json"},
                )
            )

    # Detect obsolete narration entries
    for scene_id in audio_entries:

        if scene_id not in expected_scenes:
            errors.append(
                f"Obsolete narration entry: {scene_id}"
            )

    return errors


def validate_manifest_file(
    config_path: str | Path,
    manifest_path: str | Path | None = None,
) -> list[str]:

    try:
        errors = validate_file(config_path)

        if errors:
            return errors

        config = load_config(config_path)

        audio_settings = config["settings"].get(
            "audio", {}
        )

        narration_settings = audio_settings.get(
            "narration", {}
        )

        if not isinstance(narration_settings, dict):
            return [
                "Narration settings must be an object."
            ]

        if narration_settings.get("enabled", True) is False:
            return []

        has_narration = any(
            isinstance(scene.get("narration"), str)
            and scene["narration"].strip()
            for scene in config["scenes"]
        )

        if not has_narration:
            return []

        if manifest_path is None:
            manifest_path = get_manifest_path(
                config["id"]
            )

        manifest = load_manifest(manifest_path)

        return validate_manifest(config, manifest)

    except (OSError, ValueError, UnicodeError) as error:
        return [str(error)]


if __name__ == "__main__":

    parser = argparse.ArgumentParser(
        description="Validate a narration manifest."
    )

    parser.add_argument(
        "config",
        help="Path to the video configuration.",
    )

    parser.add_argument(
        "--manifest",
        default=None,
        help="Optional custom manifest path.",
    )

    args = parser.parse_args()

    errors = validate_manifest_file(
        args.config,
        args.manifest,
    )

    if errors:
        print("\nMANIFEST VALIDATION FAILED\n")

        for index, error in enumerate(errors, start=1):
            print(f"{index}. {error}")

        print(f"\nTotal errors: {len(errors)}")

        raise SystemExit(1)

    print("\nMANIFEST VALIDATION PASSED")
    print("Narration requirements are satisfied.")

    raise SystemExit(0)
