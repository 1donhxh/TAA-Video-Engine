
import {
  Audio,
  Sequence,
  staticFile,
} from "remotion";

import { AUDIO } from "../config/audio";
import type {
  SoundEffectConfig,
} from "../types/audio";

type SoundEffectsProps = {
  effects: SoundEffectConfig[];
  enabled?: boolean;
  volume?: number;
};

export const SoundEffects: React.FC<
  SoundEffectsProps
> = ({
  effects,
  enabled = AUDIO.soundEffects.enabled,
  volume = AUDIO.soundEffects.volume,
}) => {
  if (!enabled) {
    return null;
  }

  return (
    <>
      {effects.map((effect) => (
        <Sequence
          key={effect.id}
          name={`SFX: ${effect.id}`}
          from={Math.max(
            0,
            Math.round(effect.start ?? 0)
          )}
        >
          <Audio
            src={staticFile(effect.src)}
            volume={Math.max(
              0,
              Math.min(
                1,
                effect.volume ?? volume
              )
            )}
          />
        </Sequence>
      ))}
    </>
  );
};
