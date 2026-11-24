
import {
  Audio,
  staticFile,
  interpolate,
  useVideoConfig,
} from "remotion";

import { AUDIO } from "../config/audio";
import type { MusicConfig } from "../types/audio";

export type NarrationRange = {
  startFrame: number;
  endFrame: number;
};

type BackgroundMusicProps = {
  config?: MusicConfig;
  narrationRanges?: NarrationRange[];
};

export const BackgroundMusic: React.FC<
  BackgroundMusicProps
> = ({
  config,
  narrationRanges = [],
}) => {
  const { fps, durationInFrames } =
    useVideoConfig();

  const settings = {
    ...AUDIO.music,
    ...config,
  };

  if (!settings.enabled || !settings.src) {
    return null;
  }

  const fadeInFrames = Math.max(
    1,
    settings.fadeInSeconds * fps
  );

  const fadeOutFrames = Math.max(
    1,
    settings.fadeOutSeconds * fps
  );

  const transitionFrames = Math.max(
    1,
    Math.round(fps * 0.25)
  );

  return (
    <Audio
      src={staticFile(settings.src)}
      loop={settings.loop}
      volume={(frame) => {
        const fadeIn = interpolate(
          frame,
          [0, fadeInFrames],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        );

        const fadeOut = interpolate(
          frame,
          [
            durationInFrames - fadeOutFrames,
            durationInFrames - 1,
          ],
          [1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        );

        let volume = settings.volume;

        if (settings.duckingEnabled) {
          for (const range of narrationRanges) {
            const duckIn = interpolate(
              frame,
              [
                range.startFrame - transitionFrames,
                range.startFrame,
              ],
              [settings.volume, settings.duckingVolume],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }
            );

            const duckOut = interpolate(
              frame,
              [
                range.endFrame,
                range.endFrame + transitionFrames,
              ],
              [settings.duckingVolume, settings.volume],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }
            );

            const duckedVolume = Math.max(
              duckIn,
              duckOut
            );

            volume = Math.min(
              volume,
              duckedVolume
            );
          }
        }

        return Math.max(
          0,
          Math.min(1, volume * fadeIn * fadeOut)
        );
      }}
    />
  );
};
