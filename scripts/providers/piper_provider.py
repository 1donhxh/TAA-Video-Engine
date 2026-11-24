
from pathlib import Path

from .base import TTSProvider, NarrationResult


class PiperProvider(TTSProvider):

    @property
    def name(self) -> str:
        return "piper"

    def validate_configuration(self) -> bool:
        return False

    def generate(
        self,
        text: str,
        output_path: Path,
        **settings
    ) -> NarrationResult:
        raise NotImplementedError(
            "Piper integration is not installed yet."
        )
