
import { useCurrentFrame, interpolate, Easing } from "remotion";
import { BRAND } from "../config/brand";

type AnimatedCounterProps = {
  from?: number;
  to: number;
  start?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  color?: string;
  fontSize?: number;
};

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  from = 0,
  to,
  start = 0,
  duration = 40,
  prefix = "",
  suffix = "",
  decimals = 0,
  color = BRAND.colors.yellow,
  fontSize = 150,
}) => {
  const frame = useCurrentFrame();

  const value = interpolate(
    frame,
    [start, start + Math.max(1, duration)],
    [from, to],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }
  );

  const formattedValue = value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <div
      style={{
        fontFamily: BRAND.fonts.numbers,
        fontSize,
        fontWeight: 900,
        color,
        lineHeight: 1,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {prefix}{formattedValue}{suffix}
    </div>
  );
};
