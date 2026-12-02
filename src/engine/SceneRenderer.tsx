
import { memo } from "react";
import { AbsoluteFill } from "remotion";

import { BRAND } from "../config/brand";
import { GridBackground } from "../components/GridBackground";
import { ElementRenderer } from "./ElementRenderer";
import type { MediaAssetIndex } from "./resolveMediaAsset";

import type { SceneConfig } from "../types/scene";
import type { BackgroundConfig } from "../types/engine";

type SceneRendererProps = {
  scene: SceneConfig;
  defaultBackground: BackgroundConfig;
  mediaAssets?: MediaAssetIndex;
};

export const SceneRenderer = memo(function SceneRenderer({
  scene,
  defaultBackground,
  mediaAssets,
}: SceneRendererProps) {
  const background =
    scene.background ?? defaultBackground;

  return (
    <AbsoluteFill
      data-scene-id={scene.id}
      style={{
        fontFamily: BRAND.fonts.heading,
        overflow: "hidden",
        backgroundColor: background.color,
      }}
    >
      {background.type === "grid" && (
        <GridBackground
          color={background.color}
          gridColor={background.gridColor}
          gridSize={background.gridSize}
          opacity={background.opacity}
        />
      )}

      {scene.elements.filter((element) => !element.hidden).map((element) => (
        <ElementRenderer
          key={element.id}
          element={element}
          mediaAssets={mediaAssets}
        />
      ))}
    </AbsoluteFill>
  );
});
