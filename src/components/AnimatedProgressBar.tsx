
import React from "react";
import {
  useCurrentFrame,
  interpolate,
  Easing,
} from "remotion";

import { BRAND } from "../config/brand";
import type { ProgressBarElement } from "../types/scene";

type AnimatedProgressBarProps = Omit<
  ProgressBarElement,
  "id" | "type" | "position"
>;

function clampPercentage(value: number): number {
  return Number.isFinite(value)
    ? Math.min(100, Math.max(0, value))
    : 0;
}

export const AnimatedProgressBar: React.FC<
  AnimatedProgressBarProps
> = ({
  label = "",
  value,
  from = 0,
  width = 520,
  height = 40,
  start = 0,
  duration = 30,
  color = BRAND.colors.yellow,
  trackColor = "#94A3B8",
  textColor = BRAND.colors.black,
  fontSize = 48,
  borderRadius = 20,
  showValue = true,
  decimals = 0,
}) => {
  const frame = useCurrentFrame();

  const initialValue = clampPercentage(from);
  const targetValue = clampPercentage(value);

  const animatedValue = interpolate(
    frame,
    [start, start + Math.max(1, duration)],
    [initialValue, targetValue],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }
  );

  const safeWidth = Number.isFinite(width)
    ? Math.max(1, width)
    : 520;

  const safeHeight = Number.isFinite(height)
    ? Math.max(1, height)
    : 40;

  const safeFontSize = Number.isFinite(fontSize)
    ? Math.min(300, Math.max(1, fontSize))
    : 48;

  const safeDecimals = Number.isFinite(decimals)
    ? Math.min(2, Math.max(0, Math.round(decimals)))
    : 0;

  const safeRadius = Number.isFinite(borderRadius)
    ? Math.min(
        safeHeight / 2,
        safeWidth / 2,
        Math.max(0, borderRadius)
      )
    : 0;

  const fillWidth =
    safeWidth * clampPercentage(animatedValue) / 100;

  const fillRadius = Math.min(
    safeRadius,
    fillWidth / 2
  );

  const labelFontSize =
    Math.max(12, safeFontSize * 0.55);

  const labelHeight = label
    ? labelFontSize * 1.4
    : 0;

  const valueHeight = showValue
    ? safeFontSize * 1.25
    : 0;

  const textHeight =
    labelHeight + valueHeight;

  const gap = textHeight > 0 ? 12 : 0;

  const barY = textHeight + gap;

  const totalHeight =
    barY + safeHeight;

  const formattedValue =
    animatedValue.toLocaleString("en-US", {
      minimumFractionDigits: safeDecimals,
      maximumFractionDigits: safeDecimals,
    });

  return (
    <svg
      viewBox={`0 0 ${safeWidth} ${totalHeight}`}
      width={safeWidth}
      height={totalHeight}
      style={{
        display: "block",
        fontFamily: BRAND.fonts.heading,
      }}
    >
      {label && (
        <text
          x={safeWidth / 2}
          y={labelHeight / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={labelFontSize}
          fontWeight={700}
          fill={textColor}
        >
          {label}
        </text>
      )}

      {showValue && (
        <text
          x={safeWidth / 2}
          y={labelHeight + valueHeight / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={safeFontSize}
          fontWeight={900}
          fill={textColor}
          style={{
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formattedValue}%
        </text>
      )}

      <rect
        x={0}
        y={barY}
        width={safeWidth}
        height={safeHeight}
        rx={safeRadius}
        fill={trackColor}
      />

      {fillWidth > 0 && (
        <rect
          x={0}
          y={barY}
          width={fillWidth}
          height={safeHeight}
          rx={fillRadius}
          fill={color}
        />
      )}
    </svg>
  );
};
