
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

  const musicFrames = !settings.loop && settings.durationInSeconds
    ? Math.min(durationInFrames, Math.max(1, Math.ceil(settings.durationInSeconds * fps)))
    : durationInFrames;
  const fadeInFrames = Math.max(0, Math.round(settings.fadeInSeconds * fps));
  const fadeOutFrames = Math.max(0, Math.round(settings.fadeOutSeconds * fps));
  const lastFrame = musicFrames - 1;

  const transitionFrames = Math.max(
    1,
    Math.round(fps * 0.25)
  );

  return (
    <Audio
      src={/^data:audio\/(mpeg|wav|mp4|ogg|aac|webm);base64,/i.test(settings.src)
        ? settings.src : staticFile(settings.src)}
      loop={settings.loop}
      loopVolumeCurveBehavior="extend"
      volume={(frame) => {
        const fadeIn = fadeInFrames === 0 ? 1 : Math.min(1, frame / fadeInFrames);
        const fadeOut = fadeOutFrames === 0 ? 1 : Math.min(1, (lastFrame - frame) / fadeOutFrames);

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
