
import unittest

from dataclasses import FrozenInstanceError

from scripts.pipeline.export_profiles import (
    EXPORT_PROFILES,
    DEFAULT_PROFILE,
    get_export_profile,
    list_export_profiles,
)


class TestExportProfiles(unittest.TestCase):

    def test_default_profile(self):
        self.assertEqual(
            DEFAULT_PROFILE,
            "production",
        )

    def test_default_profile_lookup(self):
        profile = get_export_profile()
        self.assertEqual(profile.name, "production")

    def test_profile_count(self):
        self.assertEqual(len(EXPORT_PROFILES), 3)

    def test_draft_resolution(self):
        profile = get_export_profile("draft")
        self.assertEqual(
            profile.get_resolution(),
            (720, 1280),
        )

    def test_production_resolution(self):
        profile = get_export_profile("production")
        self.assertEqual(
            profile.get_resolution(),
            (1080, 1920),
        )

    def test_premium_resolution(self):
        profile = get_export_profile("premium")
        self.assertEqual(
            profile.get_resolution(),
            (1440, 2560),
        )

    def test_profile_scales(self):
        expected = {
            "draft": 1.0,
            "production": 1.5,
            "premium": 2.0,
        }

        for name, scale in expected.items():
            with self.subTest(profile=name):
                self.assertEqual(
                    get_export_profile(name).scale,
                    scale,
                )

    def test_concurrency(self):
        for profile in EXPORT_PROFILES.values():
            with self.subTest(profile=profile.name):
                self.assertEqual(
                    profile.concurrency,
                    1,
                )

    def test_video_codec(self):
        for profile in EXPORT_PROFILES.values():
            with self.subTest(profile=profile.name):
                self.assertEqual(
                    profile.codec,
                    "h264",
                )

    def test_file_extension(self):
        for profile in EXPORT_PROFILES.values():
            with self.subTest(profile=profile.name):
                self.assertEqual(
                    profile.extension,
                    "mp4",
                )

    def test_case_insensitive_lookup(self):
        profile = get_export_profile("PRODUCTION")
        self.assertEqual(profile.name, "production")

    def test_whitespace_normalization(self):
        profile = get_export_profile("  draft  ")
        self.assertEqual(profile.name, "draft")

    def test_invalid_profile(self):
        with self.assertRaises(ValueError):
            get_export_profile("invalid")

    def test_empty_profile(self):
        with self.assertRaises(ValueError):
            get_export_profile("")

    def test_invalid_profile_type(self):
        with self.assertRaises(ValueError):
            get_export_profile(None)

    def test_custom_base_resolution(self):
        profile = get_export_profile("production")

        self.assertEqual(
            profile.get_resolution(1080, 1920),
            (1620, 2880),
        )

    def test_profile_serialization(self):
        profile = get_export_profile("production")
        data = profile.to_dict()

        self.assertEqual(data["name"], "production")
        self.assertEqual(data["width"], 1080)
        self.assertEqual(data["height"], 1920)
        self.assertEqual(data["scale"], 1.5)

    def test_list_profiles(self):
        profiles = list_export_profiles()

        self.assertEqual(len(profiles), 3)

        self.assertEqual(
            {profile["name"] for profile in profiles},
            {"draft", "production", "premium"},
        )

    def test_vertical_aspect_ratio(self):
        for profile in EXPORT_PROFILES.values():

            width, height = profile.get_resolution()

            with self.subTest(profile=profile.name):
                self.assertEqual(
                    width * 16,
                    height * 9,
                )

    def test_profile_immutability(self):
        profile = get_export_profile("draft")

        with self.assertRaises(FrozenInstanceError):
            setattr(profile, "scale", 3.0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
