
import os

from dotenv import load_dotenv

from .base import TTSProvider
from .elevenlabs_provider import ElevenLabsProvider
from .piper_provider import PiperProvider


load_dotenv()


def get_provider(
    provider_name: str | None = None
) -> TTSProvider:

    name = (
        provider_name
        or os.getenv("TTS_PROVIDER", "elevenlabs")
    ).strip().lower()

    if name == "elevenlabs":
        return ElevenLabsProvider()

    if name == "piper":
        return PiperProvider()

    raise ValueError(
        f"Unsupported narration provider: {name}"
    )
