
import {
  Img,
  Html5Video,
  Sequence,
  useVideoConfig,
  staticFile,
  useCurrentFrame,
} from "remotion";

import { BRAND } from "../config/brand";
import { isVectorShape, vectorShapes } from "../config/vectorShapes";
import { fadeIn } from "../animations/fadeIn";

import { AnimatedText } from "../components/AnimatedText";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { Mascot } from "../components/Mascot";
import { CreditCard } from "../components/CreditCard";
import { AnimatedBarChart } from "../components/AnimatedBarChart";
import { AnimatedPieChart } from "../components/AnimatedPieChart";
import { AnimatedLineChart } from "../components/AnimatedLineChart";
import { AnimatedProgressBar } from "../components/AnimatedProgressBar";

import type { SceneElement } from "../types/scene";
import { resolveImageSource, resolveVisualAsset } from "./resolveMediaAsset";
import type { MediaAssetIndex } from "./resolveMediaAsset";
import { getVideoClipTiming } from "./videoClipTiming";

type ElementRendererProps = {
  element: SceneElement;
  mediaAssets?: MediaAssetIndex;
};

export const ElementRenderer: React.FC<
  ElementRendererProps
> = ({ element, mediaAssets }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const clipStart = element.start ?? 0;
  const start = clipStart - (element.animationOffset ?? 0);

  const renderElement = () => {
    switch (element.type) {
      case "video": {
        const asset = mediaAssets?.get(element.assetId);
        if (asset?.type !== "video") throw new Error("Referenced video asset is unavailable.");
        const clipFrames = Math.min(element.end ?? durationInFrames, durationInFrames) - clipStart;
        if (clipFrames <= 0) return null;
        const timing = getVideoClipTiming(element, asset.durationInSeconds, fps, clipFrames);
        if (timing.durationInFrames === 0) return null;
        return (
          <Sequence from={clipStart} durationInFrames={timing.durationInFrames} layout="none">
            <Html5Video src={asset.src} muted trimBefore={timing.trimBefore} trimAfter={timing.trimAfter}
              style={{ width: element.width ?? asset.width, height: element.height ?? "auto",
                objectFit: "contain", opacity: element.opacity ?? 1, display: "block" }} />
          </Sequence>
        );
      }
      case "text":
        return (
          <AnimatedText
            text={element.text}
            start={start}
            duration={element.duration}
            fontSize={element.fontSize ?? 60}
            color={element.color ?? BRAND.colors.black}
            fontWeight={element.fontWeight}
            animation={element.animation}
            align={element.align}
          />
        );

      case "counter":
        return (
          <AnimatedCounter
            from={element.from}
            to={element.to}
            prefix={element.prefix}
            suffix={element.suffix}
            decimals={element.decimals}
            fontSize={element.fontSize}
            color={element.color ?? BRAND.colors.red}
            duration={element.duration}
            start={start}
          />
        );

      case "mascot":
        return (
          <Mascot
            pose={element.pose}
            animation={element.animation}
            size={element.size ?? 150}
            glasses={element.glasses}
            lightbulb={element.lightbulb}
            facing={element.facing}
            start={start}
          />
        );

      case "image": {
        const source = resolveImageSource(
          element,
          mediaAssets
        );

        const asset = element.assetId !== undefined
          ? resolveVisualAsset(
              element.assetId,
              mediaAssets
            )
          : undefined;

        const isSvg = asset?.type === "svg";
        const width = element.width ?? 300;

        const height =
          element.height ??
          (isSvg
            ? width * asset.height / asset.width
            : "auto");

        return (
          <Img
            src={
              (isSvg || /^(https?:\/\/|data:image\/(png|jpeg|webp);base64,)/i.test(source))
                ? source
                : staticFile(source)
            }
            style={{
              width,
              height,
              objectFit: "contain",
              opacity:
                fadeIn(
                  frame,
                  start,
                  element.duration ?? 20
                ) * (element.opacity ?? 1),
              transform: `rotate(${element.rotation ?? 0}deg)`,
            }}
          />
        );

      }

      case "shape":
        if (isVectorShape(element.shape)) {
          const vector = vectorShapes[element.shape];
          return <svg aria-hidden="true" viewBox={`0 0 ${vector.width} ${vector.height}`}
            width={element.width ?? vector.width} height={element.height ?? vector.height}
            preserveAspectRatio="none" style={{ display: "block",
              opacity: fadeIn(frame, start, element.duration ?? 20),
              transform: `rotate(${element.rotation ?? 0}deg)` }}>
            <path d={vector.path} fillRule="evenodd" fill={element.color ?? BRAND.colors.yellow} />
          </svg>;
        }
        return (
          <div
            style={{
              width: element.width ?? 200,
              height:
                element.shape === "line"
                  ? element.height ?? 5
                  : element.height ?? element.width ?? 200,
              backgroundColor:
                element.color ?? BRAND.colors.yellow,
              borderRadius:
                element.shape === "circle"
                  ? "50%"
                  : element.borderRadius ?? 0,
              opacity: fadeIn(
                frame,
                start,
                element.duration ?? 20
              ),
              transform: `rotate(${element.rotation ?? 0}deg)`,
            }}
          />
        );

      case "credit-card":
        return (
          <CreditCard
            bankName={element.bankName}
            cardholder={element.cardholder}
            lastFour={element.lastFour}
            color={element.color}
            accentColor={element.accentColor}
            width={element.width}
            rotation={element.rotation}
            start={start}
          />
        );

      case "bar-chart":
        return (
          <AnimatedBarChart
            title={element.title}
            data={element.data}
            width={element.width}
            height={element.height}
            duration={element.duration}
            prefix={element.prefix}
            suffix={element.suffix}
            highlightIndex={element.highlightIndex}
            start={start}
          />
        );

      case "pie-chart":
        return (
          <AnimatedPieChart
            {...element}
            start={start}
          />
        );

      case "line-chart":
        return (
          <AnimatedLineChart
            {...element}
            start={start}
          />
        );

      case "progress-bar":
        return (
          <AnimatedProgressBar
            {...element}
            start={start}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div
      data-scene-element={element.id}
      style={{
        position: "absolute",
        left: `${element.position.x}%`,
        top: `${element.position.y}%`,
        transform: `translate(-50%, -50%) rotate(${element.transform?.rotation ?? 0}deg) scale(${element.transform?.scale ?? 1})`,
        zIndex: element.zIndex ?? 1,
        width:
          element.type === "text"
            ? element.width ?? "85%"
            : "max-content",
        visibility: frame < clipStart || (element.end !== undefined && frame >= element.end) ? "hidden" : "visible",
      }}
    >
      {renderElement()}
    </div>
  );
};
