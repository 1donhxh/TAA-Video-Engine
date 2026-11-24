
import type { VideoConfig } from "../types/engine";

export const calculateDuration = (
  config: VideoConfig
): number => {
  return Math.round(
    config.settings.durationInSeconds *
    config.settings.fps
  );
};
