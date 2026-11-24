
import type { VideoConfig } from "../types/engine";

export const validateVideo = (
  config: VideoConfig
): string[] => {
  const errors: string[] = [];

  if (!config.id?.trim()) {
    errors.push("Video ID is required.");
  }

  if (!config.title?.trim()) {
    errors.push("Video title is required.");
  }

  if (
  config.template !== "financial" &&
  config.template !== "comparison" &&
  config.template !== "did-you-know"
) {
  errors.push("Invalid video template.");
}

  if (
    !Number.isInteger(config.settings.width) ||
    config.settings.width <= 0
  ) {
    errors.push("Invalid video width.");
  }

  if (
    !Number.isInteger(config.settings.height) ||
    config.settings.height <= 0
  ) {
    errors.push("Invalid video height.");
  }

  if (config.settings.fps !== 30) {
    errors.push("Current templates require 30 FPS.");
  }

  if (config.settings.durationInSeconds !== 20) {
    errors.push("Current templates require 20 seconds.");
  }

  if (!config.content) {
    errors.push("Video content is required.");
  }

  return errors;
};
