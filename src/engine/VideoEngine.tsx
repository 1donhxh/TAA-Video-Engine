
import { AbsoluteFill } from "remotion";

import { FinancialExplainer } from "../templates/FinancialExplainer";
import { ComparisonExplainer } from "../templates/ComparisonExplainer";
import { DidYouKnow } from "../templates/DidYouKnow";

import type { VideoConfig } from "../types/engine";

type VideoEngineProps = {
  config: VideoConfig;
};

export const VideoEngine: React.FC<VideoEngineProps> = ({
  config,
}) => {
  return (
    <AbsoluteFill>
      {config.template === "financial" && (
        <FinancialExplainer {...config.content} />
      )}

      {config.template === "comparison" && (
        <ComparisonExplainer {...config.content} />
      )}

      {config.template === "did-you-know" && (
        <DidYouKnow {...config.content} />
      )}
    </AbsoluteFill>
  );
};
