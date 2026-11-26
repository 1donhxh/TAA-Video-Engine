
import argparse
import json
import re
from pathlib import Path

from providers.factory import get_provider
from pipeline.validator import load_config, needs_generated_narration

ROOT = Path(__file__).resolve().parents[1]
AUDIO_ROOT = ROOT / "public" / "audio" / "narration"


def validate_id(value):
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", value):
        raise ValueError(f"Invalid ID: {value}")
    return value


def generate_narration(video_path):
    video_path = Path(video_path)

    if not video_path.is_absolute():
        video_path = ROOT / video_path

    config = load_config(video_path)

    video_id = validate_id(config["id"])
    provider = get_provider()

    if not provider.validate_configuration():
        raise RuntimeError("TTS provider is not configured.")

    output_dir = AUDIO_ROOT / video_id
    output_dir.mkdir(parents=True, exist_ok=True)

    manifest = {
        "videoId": video_id,
        "provider": provider.name,
        "scenes": []
    }

    total_characters = 0
    generated_characters = 0
    total_audio_duration = 0
    warnings = []

    print(f"\nVideo: {config['title']}")
    print(f"Provider: {provider.name}")
    print("=" * 50)

    for scene in config["scenes"]:
        scene_id = validate_id(scene["id"])
        if not needs_generated_narration(scene):
            print(f"Skipping {scene_id}: No narration")
            continue
        narration = scene["narration"].strip()
        scene_duration = scene["durationInSeconds"]

        print(f"\nScene: {scene['name']}")

        output_path = output_dir / f"{scene_id}.mp3"

        result = provider.generate(
            narration,
            output_path
        )

        total_characters += result.character_count
        total_audio_duration += result.duration_seconds

        if not result.cached:
            generated_characters += result.character_count

        overflow = result.duration_seconds > scene_duration

        if overflow:
            warnings.append(
                f"{scene_id}: Narration exceeds scene "
                f"duration by "
                f"{result.duration_seconds - scene_duration:.2f}s"
            )

        manifest["scenes"].append({
            "sceneId": scene_id,
            "narration": narration,
            "audio": result.audio_path.resolve()
                .relative_to(ROOT / "public").as_posix(),
            "timestamps": (
                result.timestamps_path.resolve()
                .relative_to(ROOT / "public").as_posix()
                if result.timestamps_path else None
            ),
            "audioDuration": result.duration_seconds,
            "sceneDuration": scene_duration,
            "overflow": overflow
        })

        print(f"Audio: {result.duration_seconds:.2f}s")
        print(f"Scene: {scene_duration:.2f}s")
        print(f"Cached: {result.cached}")

    manifest_path = output_dir / "manifest.json"

    manifest_path.write_text(
        json.dumps(manifest, indent=2),
        encoding="utf-8"
    )

    print("\n" + "=" * 50)
    print("NARRATION GENERATION COMPLETE")
    print("=" * 50)
    print(f"Scenes processed: {len(manifest['scenes'])}")
    print(f"Total characters: {total_characters}")
    print(f"New characters: {generated_characters}")
    print(f"Audio duration: {total_audio_duration:.2f}s")
    print(f"Manifest: {manifest_path}")

    if warnings:
        print("\nTIMING WARNINGS:")
        for warning in warnings:
            print(f"- {warning}")
    else:
        print("\nAll narration fits within scene durations.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Generate scene narration"
    )

    parser.add_argument(
        "video",
        help="Path to the video JSON file"
    )

    args = parser.parse_args()
    generate_narration(args.video)
