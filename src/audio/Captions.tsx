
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
};

export const Captions: React.FC<CaptionsProps> = ({
  groups,
  fontSize = 38,
  bottom = 120,
  color = BRAND.colors.black,
  highlightColor = "#D49B00",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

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
        bottom,
        left: "50%",
        transform: "translateX(-50%)",
        width: "85%",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        columnGap: 10,
        rowGap: 4,
        fontFamily: BRAND.fonts.heading,
        fontSize,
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
              color: isActive
                ? highlightColor
                : color,
            }}
          >
            {word.text}
          </span>
        );
      })}
    </div>
  );
};
