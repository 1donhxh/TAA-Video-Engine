
import { Composition } from "remotion";
import { MyComposition } from "./Composition";
import { ComponentShowcase } from "./scenes/ComponentShowcase";
import { FinancialExplainer } from "./templates/FinancialExplainer";
import { BRAND } from "./config/brand";
import { ComparisonExplainer } from "./templates/ComparisonExplainer";
import { DidYouKnow } from "./templates/DidYouKnow";
import { VideoEngine } from "./engine/VideoEngine";
import { calculateDuration } from "./engine/calculateDuration";
import { validateVideo } from "./engine/validateVideo";
import type { VideoConfig } from "./types/engine";
import exampleVideo from "./data/videos/example.json";
import { DynamicVideo } from "./engine/DynamicVideo";
import { calculateTotalDuration } from "./engine/calculateTimeline";
import type { DynamicVideoConfig } from "./types/scene";
import dynamicExample from "./data/videos/dynamic-example.json";
import audioManifest from "../public/audio/narration/dynamic-001/manifest.json";
import type { AudioManifest } from "./types/audio";
import { optimizeTiming } from "./engine/optimizeTiming";


const videoConfig = exampleVideo as VideoConfig;

const validationErrors = validateVideo(videoConfig);

if (validationErrors.length > 0) {
  throw new Error(validationErrors.join("\n"));
}
const originalDynamicConfig =
  dynamicExample as DynamicVideoConfig;

const dynamicConfig = optimizeTiming(
  originalDynamicConfig,
  audioManifest as AudioManifest
);
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MyComp"
        component={MyComposition}
        durationInFrames={150}
        fps={30}
        width={720}
        height={1280}
      />

      <Composition
        id="ComponentShowcase"
        component={ComponentShowcase}
        durationInFrames={270}
        fps={BRAND.video.fps}
        width={BRAND.video.width}
        height={BRAND.video.height}
      />

      <Composition
        id="FinancialExplainer"
        component={FinancialExplainer}
        durationInFrames={600}
        fps={BRAND.video.fps}
        width={BRAND.video.width}
        height={BRAND.video.height}
        defaultProps={{
          title: "HOW DOES CREDIT CARD INTEREST WORK?",
          statistic: 24,
          suffix: "%",
          statisticLabel: "ANNUAL INTEREST RATE",
          explanation:
            "At 24% APR, a constant $1,000 balance would cost roughly $240 in interest over one year, before compounding and fees.",
          conclusion: "UNDERSTAND YOUR APR.",
          bankName: "EXAMPLE BANK",
        }}
      />

<Composition
  id="ComparisonExplainer"
  component={ComparisonExplainer}
  durationInFrames={600}
  fps={BRAND.video.fps}
  width={BRAND.video.width}
  height={BRAND.video.height}
  defaultProps={{
    title: "WHICH PHONE PLAN IS CHEAPER?",
    subtitle: "PER MONTH",
    optionA: {
      title: "PLAN A",
      value: "$15",
      details: ["$60 setup fee"],
      total: 240,
    },
    optionB: {
      title: "PLAN B",
      value: "$20",
      details: ["$0 setup fee"],
      total: 240,
    },
    comparisonLabel: "TOTAL AFTER 12 MONTHS",
    prefix: "$",
    winner: "tie",
    conclusion:
      "Both plans cost $240 after one year. Plan A becomes cheaper in month 13.",
  }}
/>

<Composition
  id="DidYouKnow"
  component={DidYouKnow}
  durationInFrames={600}
  fps={BRAND.video.fps}
  width={BRAND.video.width}
  height={BRAND.video.height}
  defaultProps={{
    title: "HOW FAST DOES LIGHT TRAVEL?",
    statistic: 299792,
    suffix: "",
    fact: "KILOMETRES PER SECOND IN A VACUUM",
    explanation:
      "Light travels so fast that it could circle Earth's equator about 7.5 times in one second, if it could follow that path.",
    conclusion:
      "EVEN LIGHT TAKES TIME TO TRAVEL.",
  }}
/>

<Composition
  id="VideoEngine"
  component={VideoEngine}
  durationInFrames={calculateDuration(videoConfig)}
  fps={videoConfig.settings.fps}
  width={videoConfig.settings.width}
  height={videoConfig.settings.height}
  defaultProps={{
    config: videoConfig,
  }}
/>

<Composition
  id="DynamicVideo"
  component={DynamicVideo}
  durationInFrames={calculateTotalDuration(dynamicConfig)}
  fps={dynamicConfig.settings.fps}
  width={dynamicConfig.settings.width}
  height={dynamicConfig.settings.height}
  defaultProps={{
  config: dynamicConfig,
  audioManifest: audioManifest as AudioManifest,
}}
/>

    </>
  );
};
