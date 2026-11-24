
import type {
  FinancialExplainerProps,
  ComparisonExplainerProps,
  DidYouKnowProps,
} from "./video";

export type BackgroundConfig = {
  type: "grid" | "solid";
  color: string;
  gridColor?: string;
  gridSize?: number;
  opacity?: number;
};

export type VideoSettings = {
  width: number;
  height: number;
  fps: number;
  durationInSeconds: number;
  background: BackgroundConfig;
};

export type VideoContent =
  | {
      template: "financial";
      content: FinancialExplainerProps;
    }
  | {
      template: "comparison";
      content: ComparisonExplainerProps;
    }
  | {
      template: "did-you-know";
      content: DidYouKnowProps;
    };

export type VideoConfig = {
  id: string;
  title: string;
  version: string;
  settings: VideoSettings;
} & VideoContent;
