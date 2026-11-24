
import type {
  DynamicVideoConfig,
  TimelineScene,
} from "../types/scene";

export const calculateTimeline = (
  config: DynamicVideoConfig
): TimelineScene[] => {
  let currentFrame = 0;

  return config.scenes.map((scene) => {
    const durationInFrames = Math.max(
      1,
      Math.round(
        scene.durationInSeconds * config.settings.fps
      )
    );

    const startFrame = currentFrame;
    const endFrame = startFrame + durationInFrames;

    currentFrame = endFrame;

    return {
      scene,
      startFrame,
      durationInFrames,
      endFrame,
    };
  });
};

export const calculateTotalDuration = (
  config: DynamicVideoConfig
): number => {
  return calculateTimeline(config).reduce(
    (total, scene) => total + scene.durationInFrames,
    0
  );
};
