
import { TIMING } from "../config/timing";

import type {
  DynamicVideoConfig,
  SceneConfig,
} from "../types/scene";

import type {
  AudioManifest,
} from "../types/audio";

const calculateVisualDuration = (
  scene: SceneConfig,
  fps: number
): number => {
  let latestFrame = 0;

  for (const element of scene.elements) {
    const start = element.start ?? 0;

    const duration =
      "duration" in element
        ? element.duration ?? 40
        : 40;

    const endFrame = start + duration;

    latestFrame = Math.max(
      latestFrame,
      endFrame
    );
  }

  return latestFrame / fps + 0.5;
};

export const optimizeTiming = (
  config: DynamicVideoConfig,
  audioManifest?: AudioManifest
): DynamicVideoConfig => {
  if (
    !TIMING.enabled ||
    !audioManifest ||
    audioManifest.videoId !== config.id
  ) {
    return config;
  }

  const fps = config.settings.fps;

  const scenes = config.scenes.map((scene) => {
    const audio = audioManifest.scenes.find(
      (item) =>
        item.sceneId === scene.id &&
        item.narration === scene.narration?.trim()
    );

    if (!audio) {
      return scene;
    }

    const padding =
      scene.narrationPadding ??
      TIMING.narrationPadding;

    const minimumDuration =
      scene.minimumDuration ??
      TIMING.minimumSceneDuration;

    const narrationDuration =
      audio.audioDuration + padding;

    const visualDuration =
      TIMING.preserveVisualAnimations
        ? calculateVisualDuration(scene, fps)
        : 0;

    const optimizedDuration = Math.max(
      narrationDuration,
      minimumDuration,
      visualDuration,
      scene.timingMode === "fixed"
        ? scene.durationInSeconds
        : 0
    );

    const roundedDuration =
      Math.ceil(optimizedDuration * fps) / fps;

    return {
      ...scene,
      durationInSeconds: roundedDuration,
    };
  });

  return {
    ...config,
    scenes,
  };
};
