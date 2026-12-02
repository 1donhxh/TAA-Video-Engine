
from pathlib import Path, PureWindowsPath
from typing import Any
if __package__:
    from .embedded_media import is_embedded, validate_embedded
    from .project_media_validator import (
        validate_project_media,
        validate_image_reference,
    )
else:
    from embedded_media import is_embedded, validate_embedded
    from project_media_validator import (
        validate_project_media,
        validate_image_reference,
    )


ROOT = Path(__file__).resolve().parents[2]
PUBLIC_DIR = (ROOT / "public").resolve()

IMAGE_EXTENSIONS = {
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".svg",
    ".gif",
}

AUDIO_EXTENSIONS = {
    ".mp3",
    ".wav",
    ".ogg",
    ".m4a",
    ".aac",
    ".flac",
}


def validate_asset(
    source: Any,
    label: str,
    allowed_extensions: set[str],
) -> list[str]:

    if not isinstance(source, str) or not source.strip():
        return [f"{label}: Asset path is missing or invalid."]

    if (
        Path(source).is_absolute()
        or PureWindowsPath(source).drive
        or "\\" in source
        or ":" in source
        or ".." in Path(source).parts
    ):
        return [
            f"{label}: Use a relative path inside public/."
        ]

    try:
        asset_path = (PUBLIC_DIR / source).resolve()

        if not asset_path.is_relative_to(PUBLIC_DIR):
            return [
                f"{label}: Asset is outside the public directory."
            ]

        if asset_path.suffix.lower() not in allowed_extensions:
            return [
                f"{label}: Unsupported file format "
                f"'{asset_path.suffix}'."
            ]

        if not asset_path.is_file():
            return [
                f"{label}: Asset not found: {source}"
            ]

        if asset_path.stat().st_size == 0:
            return [
                f"{label}: Asset file is empty: {source}"
            ]

    except (OSError, ValueError, RuntimeError) as error:
        return [f"{label}: {error}"]

    return []


def validate_media(source: Any, label: str, kind: str) -> list[str]:
    if not is_embedded(source):
        return validate_asset(source, label, IMAGE_EXTENSIONS if kind == "image" else AUDIO_EXTENSIONS)
    try:
        validate_embedded(source, kind)
    except (OSError, ValueError, RuntimeError) as error:
        return [f"{label}: {error}"]
    return []


def is_studio_project(config: dict) -> bool:
    music = config["settings"].get("audio", {}).get("music", {})
    return bool(config.get("assets")) or config.get("preserveSceneTiming") is True or is_embedded(music.get("src")) or any(
        scene.get("recordedNarration") is not None
        or any(is_embedded(element.get("src")) for element in scene["elements"] if element["type"] == "image")
        or any(is_embedded(effect.get("src")) for effect in scene.get("soundEffects", []))
        for scene in config["scenes"]
    )


def validate_assets(config: dict) -> list[str]:

    media_assets, errors = validate_project_media(config)

    settings = config.get("settings", {})

    if not isinstance(settings, dict):
        return ["Video settings must be an object."]

    audio = settings.get("audio", {})

    if not isinstance(audio, dict):
        return ["Settings.audio must be an object."]

    # Validate background music
    music = audio.get("music", {})

    if not isinstance(music, dict):
        errors.append("Music settings must be an object.")
    elif is_embedded(music.get("src")) or (
        music.get("enabled", True) and ("src" in music or music.get("enabled") is True)
    ):
        errors.extend(
            validate_media(
                music.get("src"),
                "Background music",
                "audio",
            )
        )

    # Global sound effect settings
    sfx_settings = audio.get("soundEffects", {})

    if not isinstance(sfx_settings, dict):
        errors.append(
            "Sound effect settings must be an object."
        )
        sfx_settings = {}

    sfx_enabled = sfx_settings.get("enabled", True)

    scenes = config.get("scenes", [])

    if not isinstance(scenes, list):
        return errors + ["Scenes must be a list."]

    for scene in scenes:

        if not isinstance(scene, dict):
            continue

        scene_id = scene.get("id", "unknown")
        recording = scene.get("recordedNarration")
        if isinstance(recording, dict):
            errors.extend(validate_media(recording.get("src"), f"Scene {scene_id}, recording", "audio"))

        # Validate image elements
        elements = scene.get("elements", [])

        if isinstance(elements, list):
            for element in elements:

                if not isinstance(element, dict):
                    continue

                if element.get("type") == "video":
                    asset_id = element.get("assetId")
                    asset = media_assets.get(asset_id) if isinstance(asset_id, str) else None
                    if not asset or asset.get("type") != "video" or "src" in element:
                        errors.append(f"Scene {scene_id}: Invalid video asset reference.")
                        continue
                    duration = asset["durationInSeconds"]
                    start = element.get("sourceStart", 0)
                    end = element.get("sourceEnd", duration)
                    if type(start) not in (int, float) or type(end) not in (int, float) or not 0 <= start < end <= duration:
                        errors.append(f"Scene {scene_id}: Invalid video source trim.")

                if element.get("type") == "image":

                    element_id = element.get(
                        "id", "unknown"
                    )

                    label = f"Scene {scene_id}, image {element_id}"

                    reference_errors = validate_image_reference(
                        element,
                        media_assets,
                        label,
                    )

                    errors.extend(reference_errors)

                    if not reference_errors and "assetId" not in element:
                        errors.extend(
                            validate_media(
                                element.get("src"),
                                label,
                                "image",
                            )
                        )

        # Validate sound effects
        effects = scene.get("soundEffects", [])

        if not isinstance(effects, list):
            errors.append(
                f"Scene {scene_id}: Sound effects must be a list."
            )
            continue

        for effect in effects:

            if not isinstance(effect, dict):
                if sfx_enabled:
                    errors.append(f"Scene {scene_id}: Invalid sound effect.")
                continue

            effect_id = effect.get("id", "unknown")

            if sfx_enabled or is_embedded(effect.get("src")):
                errors.extend(
                    validate_media(effect.get("src"), f"Scene {scene_id}, SFX {effect_id}", "audio")
                )

    return errors
