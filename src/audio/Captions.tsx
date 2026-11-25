
import {
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { BRAND } from "../config/brand";
import type { CaptionGroup } from "../types/audio";

type CaptionsProps = {
  groups: CaptionGroup[];
  fontSize?: number;
  bottom?: number;
  color?: string;
  highlightColor?: string;
  boxed?: boolean;
};

export const Captions: React.FC<CaptionsProps> = ({
  groups,
  fontSize = 38,
  bottom = 120,
  color = BRAND.colors.black,
  highlightColor = "#D49B00",
  boxed = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const captionSize = boxed ? Math.max(fontSize, Math.min(width, height) * 0.085) : fontSize;

  const currentTime = frame / fps;

  const activeGroup = groups.find(
    (group) =>
      currentTime >= group.start &&
      currentTime < group.end
  );

  if (!activeGroup) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        bottom: boxed ? Math.min(bottom, height * 0.15) : bottom,
        left: "50%",
        transform: "translateX(-50%)",
        width: boxed ? "92%" : "85%",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        columnGap: 10,
        rowGap: 4,
        fontFamily: BRAND.fonts.heading,
        fontSize: captionSize,
        fontWeight: 900,
        lineHeight: 1.3,
        textAlign: "center",
        zIndex: 100,
        pointerEvents: "none",
      }}
    >
      {activeGroup.words.map((word, index) => {
        const isActive =
          currentTime >= word.start &&
          currentTime < word.end;

        return (
          <span
            key={`${word.start}-${index}`}
            style={{
              color: boxed ? "#FFFFFF" : isActive ? highlightColor : color,
              ...(boxed && {
                maxWidth: "100%",
                boxSizing: "border-box",
                overflowWrap: "anywhere",
                backgroundColor: "#101827",
                padding: "0.16em 0.4em",
                borderRadius: "0.18em",
              }),
            }}
          >
            {word.text}
          </span>
        );
      })}
    </div>
  );
};
