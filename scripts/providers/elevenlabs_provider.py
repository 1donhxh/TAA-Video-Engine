
import os
import json
import base64
import hashlib
import subprocess
from pathlib import Path

import requests
from dotenv import load_dotenv

from .base import TTSProvider, NarrationResult


load_dotenv()


class ElevenLabsProvider(TTSProvider):

    BASE_URL = "https://api.elevenlabs.io/v1"

    def __init__(self):
        self.api_key = os.getenv("ELEVENLABS_API_KEY", "")
        self.voice_id = os.getenv("ELEVENLABS_VOICE_ID", "")
        self.model_id = os.getenv(
            "ELEVENLABS_MODEL_ID",
            "eleven_flash_v2_5"
        )

        self.output_format = os.getenv(
            "ELEVENLABS_OUTPUT_FORMAT",
            "mp3_44100_128"
        )

        self.voice_settings = {
            "stability": float(
                os.getenv("ELEVENLABS_STABILITY", "0.5")
            ),
            "similarity_boost": float(
                os.getenv("ELEVENLABS_SIMILARITY_BOOST", "0.75")
            ),
            "style": float(
                os.getenv("ELEVENLABS_STYLE", "0.0")
            ),
            "speed": float(
                os.getenv("ELEVENLABS_SPEED", "1.0")
            ),
            "use_speaker_boost": True
        }

        self.cache_enabled = (
            os.getenv("TTS_CACHE_ENABLED", "true").lower()
            == "true"
        )

    @property
    def name(self) -> str:
        return "elevenlabs"

    def validate_configuration(self) -> bool:
        return bool(self.api_key and self.voice_id)

    def get_audio_duration(self, audio_path: Path) -> float:
        result = subprocess.run(
            [
                "ffprobe",
                "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                str(audio_path)
            ],
            capture_output=True,
            text=True,
            check=True
        )

        return float(result.stdout.strip())

    def generate(
        self,
        text: str,
        output_path: Path,
        **settings
    ) -> NarrationResult:

        if not self.validate_configuration():
            raise ValueError(
                "ElevenLabs API key or voice ID is missing."
            )

        if not text.strip():
            raise ValueError("Narration text cannot be empty.")

        output_path = Path(output_path)
        output_path.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        timestamps_path = output_path.with_suffix(".json")
        cache_path = output_path.with_suffix(".cache.json")

        voice_id = settings.get("voice_id", self.voice_id)
        model_id = settings.get("model_id", self.model_id)

        voice_settings = {
            **self.voice_settings,
            **settings.get("voice_settings", {})
        }

        payload = {
            "text": text,
            "model_id": model_id,
            "voice_settings": voice_settings
        }

        cache_data = {
            "provider": self.name,
            "voice_id": voice_id,
            "output_format": self.output_format,
            "payload": payload
        }

        cache_key = hashlib.sha256(
            json.dumps(
                cache_data,
                sort_keys=True
            ).encode("utf-8")
        ).hexdigest()

        # Reuse previously generated audio
        if (
            self.cache_enabled
            and output_path.exists()
            and timestamps_path.exists()
            and cache_path.exists()
        ):
            try:
                cached_data = json.loads(
                    cache_path.read_text(encoding="utf-8")
                )

                if cached_data.get("key") == cache_key:
                    duration = self.get_audio_duration(
                        output_path
                    )

                    print("Using cached narration.")

                    return NarrationResult(
                        audio_path=output_path,
                        duration_seconds=duration,
                        provider=self.name,
                        character_count=len(text),
                        timestamps_path=timestamps_path,
                        cached=True
                    )

            except (ValueError, OSError, subprocess.SubprocessError):
                pass

        url = (
            f"{self.BASE_URL}/text-to-speech/"
            f"{voice_id}/with-timestamps"
        )

        headers = {
            "xi-api-key": self.api_key,
            "Content-Type": "application/json"
        }

        print(
            f"Generating narration: {len(text)} characters"
        )

        response = requests.post(
            url,
            headers=headers,
            params={
                "output_format": self.output_format
            },
            json=payload,
            timeout=120
        )

        if not response.ok:
            raise RuntimeError(
                f"ElevenLabs error "
                f"({response.status_code}): "
                f"{response.text}"
            )

        data = response.json()

        # Decode and save audio
        audio_bytes = base64.b64decode(
            data["audio_base64"]
        )

        output_path.write_bytes(audio_bytes)

        # Save character alignment data
        timestamps = {
            "alignment": data.get("alignment"),
            "normalized_alignment": data.get(
                "normalized_alignment"
            )
        }

        timestamps_path.write_text(
            json.dumps(timestamps, indent=2),
            encoding="utf-8"
        )

        duration = self.get_audio_duration(output_path)

        # Save cache fingerprint
        cache_path.write_text(
            json.dumps(
                {"key": cache_key},
                indent=2
            ),
            encoding="utf-8"
        )

        return NarrationResult(
            audio_path=output_path,
            duration_seconds=duration,
            provider=self.name,
            character_count=len(text),
            timestamps_path=timestamps_path,
            cached=False
        )
