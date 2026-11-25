
import type { CalculateMetadataFunction } from "remotion";

import type { DynamicVideoConfig } from "../types/scene";
import type { AudioManifest } from "../types/audio";

import { optimizeTiming } from "./optimizeTiming";
import { calculateTotalDuration } from "./calculateTimeline";

export type DynamicVideoProps = {
  config: DynamicVideoConfig;
  audioManifest?: AudioManifest;
  preserveSceneTiming?: boolean;
};

export const calculateMetadata: CalculateMetadataFunction<
  DynamicVideoProps
> = ({ props }) => {
  const config = props.preserveSceneTiming ? props.config : optimizeTiming(
    props.config,
    props.audioManifest
  );

  return {
    durationInFrames: calculateTotalDuration(config),
    fps: config.settings.fps,
    width: config.settings.width,
    height: config.settings.height,

    props: {
      ...props,
      config,
    },
  };
};
