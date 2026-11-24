
import { useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND } from "../config/brand";
import { fadeIn } from "../animations/fadeIn";
import { slideIn } from "../animations/slideIn";
import { scaleIn } from "../animations/scaleIn";

type AnimatedTextProps = {
  text: string;
  start?: number;
  duration?: number;
  fontSize?: number;
  color?: string;
  fontWeight?: number;
  animation?: "fade" | "slide" | "scale";
  align?: "left" | "center" | "right";
};

export const AnimatedText: React.FC<AnimatedTextProps> = ({
  text,
  start = 0,
  duration = 20,
  fontSize = 60,
  color = BRAND.colors.ivory,
  fontWeight = 800,
  animation = "slide",
  align = "center",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = fadeIn(frame, start, duration);

  const transform =
    animation === "slide"
      ? `translateY(${slideIn(frame, start, duration, 60)}px)`
      : animation === "scale"
        ? `scale(${scaleIn(frame, fps, start)})`
        : "none";

  return (
    <div
      style={{
        fontFamily: BRAND.fonts.heading,
        fontSize,
        fontWeight,
        color,
        textAlign: align,
        opacity,
        transform,
        lineHeight: 1.15,
      }}
    >
      {text}
    </div>
  );
};
