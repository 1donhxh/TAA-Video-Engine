
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path


@dataclass
class NarrationResult:
    audio_path: Path
    duration_seconds: float
    provider: str
    character_count: int
    timestamps_path: Path | None = None
    cached: bool = False


class TTSProvider(ABC):

    @property
    @abstractmethod
    def name(self) -> str:
        pass

    @abstractmethod
    def generate(
        self,
        text: str,
        output_path: Path,
        **settings
    ) -> NarrationResult:
        pass

    @abstractmethod
    def validate_configuration(self) -> bool:
        pass
