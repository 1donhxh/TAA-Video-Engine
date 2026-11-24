
import { AbsoluteFill } from "remotion";

import { BRAND } from "../config/brand";
import { GridBackground } from "../components/GridBackground";
import { ElementRenderer } from "./ElementRenderer";

import type { SceneConfig } from "../types/scene";
import type { BackgroundConfig } from "../types/engine";

type SceneRendererProps = {
  scene: SceneConfig;
  defaultBackground: BackgroundConfig;
};

export const SceneRenderer: React.FC<
  SceneRendererProps
> = ({ scene, defaultBackground }) => {
  const background =
    scene.background ?? defaultBackground;

  return (
    <AbsoluteFill
      style={{
        fontFamily: BRAND.fonts.heading,
        overflow: "hidden",
        backgroundColor: background.color,
      }}
    >
      {/* Scene background */}
      {background.type === "grid" && (
        <GridBackground
          color={background.color}
          gridColor={background.gridColor}
          gridSize={background.gridSize}
          opacity={background.opacity}
        />
      )}

      {/* Render all scene elements */}
      {scene.elements.map((element) => (
        <ElementRenderer
          key={element.id}
          element={element}
        />
      ))}
    </AbsoluteFill>
  );
};
