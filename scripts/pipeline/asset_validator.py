
from pathlib import Path, PureWindowsPath
from typing import Any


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
        or "://" in source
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


def validate_assets(config: dict) -> list[str]:

    errors: list[str] = []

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
    elif music.get("enabled", True) and (
        "src" in music or music.get("enabled") is True
    ):
        errors.extend(
            validate_asset(
                music.get("src"),
                "Background music",
                AUDIO_EXTENSIONS,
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

        # Validate image elements
        elements = scene.get("elements", [])

        if isinstance(elements, list):
            for element in elements:

                if not isinstance(element, dict):
                    continue

                if element.get("type") == "image":

                    element_id = element.get(
                        "id", "unknown"
                    )

                    errors.extend(
                        validate_asset(
                            element.get("src"),
                            f"Scene {scene_id}, image {element_id}",
                            IMAGE_EXTENSIONS,
                        )
                    )

        # Validate sound effects
        effects = scene.get("soundEffects", [])

        if not isinstance(effects, list):
            errors.append(
                f"Scene {scene_id}: Sound effects must be a list."
            )
            continue

        if not sfx_enabled:
            continue

        for effect in effects:

            if not isinstance(effect, dict):
                errors.append(
                    f"Scene {scene_id}: Invalid sound effect."
                )
                continue

            effect_id = effect.get("id", "unknown")

            errors.extend(
                validate_asset(
                    effect.get("src"),
                    f"Scene {scene_id}, SFX {effect_id}",
                    AUDIO_EXTENSIONS,
                )
            )

    return errors
