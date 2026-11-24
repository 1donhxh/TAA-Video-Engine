
import { AbsoluteFill } from "remotion";

type GridBackgroundProps = {
  color?: string;
  gridColor?: string;
  gridSize?: number;
  opacity?: number;
};

export const GridBackground: React.FC<GridBackgroundProps> = ({
  color = "#EDEEF1",
  gridColor = "#B8BEC8",
  gridSize = 40,
  opacity = 0.35,
}) => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: color,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage: `
            linear-gradient(to right, ${gridColor} 1px, transparent 1px),
            linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)
          `,
          backgroundSize: `${gridSize}px ${gridSize}px`,
          opacity,
        }}
      />
    </AbsoluteFill>
  );
};
