
import argparse
import json

from dataclasses import dataclass, asdict


@dataclass(frozen=True)
class ExportProfile:

    name: str
    description: str
    scale: float
    concurrency: int
    codec: str
    extension: str

    def get_resolution(
        self,
        width: int = 720,
        height: int = 1280,
    ) -> tuple[int, int]:

        return (
            round(width * self.scale),
            round(height * self.scale),
        )

    def to_dict(self) -> dict:

        width, height = self.get_resolution()

        return {
            **asdict(self),
            "width": width,
            "height": height,
        }


EXPORT_PROFILES = {

    "draft": ExportProfile(
        name="draft",
        description="Fast previews and testing",
        scale=1.0,
        concurrency=1,
        codec="h264",
        extension="mp4",
    ),

    "production": ExportProfile(
        name="production",
        description="YouTube Shorts and TikTok",
        scale=1.5,
        concurrency=1,
        codec="h264",
        extension="mp4",
    ),

    "premium": ExportProfile(
        name="premium",
        description="Higher-resolution exports",
        scale=2.0,
        concurrency=1,
        codec="h264",
        extension="mp4",
    ),
}


DEFAULT_PROFILE = "production"


def get_export_profile(
    name: str = DEFAULT_PROFILE,
) -> ExportProfile:

    if not isinstance(name, str):

        raise ValueError(
            "Profile name must be a string."
        )

    name = name.strip().lower()

    if name not in EXPORT_PROFILES:

        available = ", ".join(
            EXPORT_PROFILES.keys()
        )

        raise ValueError(
            f"Unknown export profile: '{name}'. "
            f"Available profiles: {available}"
        )

    return EXPORT_PROFILES[name]


def list_export_profiles() -> list[dict]:

    return [
        profile.to_dict()
        for profile in EXPORT_PROFILES.values()
    ]


def main() -> None:

    parser = argparse.ArgumentParser(
        description="The Animated Answer Export Profiles"
    )

    parser.add_argument(
        "profile",
        nargs="?",
        default=None,
        help="Export profile name.",
    )

    args = parser.parse_args()

    try:

        if args.profile is None:

            result = {
                "default": DEFAULT_PROFILE,
                "profiles": list_export_profiles(),
            }

        else:

            result = get_export_profile(
                args.profile
            ).to_dict()

        print(
            json.dumps(
                result,
                indent=2,
            )
        )

    except ValueError as error:

        print(f"PROFILE ERROR: {error}")

        raise SystemExit(1)


if __name__ == "__main__":
    main()
