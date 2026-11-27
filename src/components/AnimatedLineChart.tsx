
import React from "react";
import {
  useCurrentFrame,
  interpolate,
  Easing,
} from "remotion";

import { BRAND } from "../config/brand";
import type { LineChartElement } from "../types/scene";

type AnimatedLineChartProps = Omit<
  LineChartElement,
  "id" | "type" | "position"
>;

export const AnimatedLineChart: React.FC<
  AnimatedLineChartProps
> = ({
  title = "",
  data,
  width = 560,
  height = 360,
  start = 0,
  duration = 30,
  color = BRAND.colors.yellow,
  backgroundColor = BRAND.colors.navy,
  textColor = BRAND.colors.white,
  strokeWidth = 4,
  showPoints = true,
  showGrid = true,
  showLabels = true,
  showValues = true,
  prefix = "",
  suffix = "",
}) => {
  const frame = useCurrentFrame();

  const progress = interpolate(
    frame,
    [start, start + Math.max(1, duration)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }
  );

  const chartWidth = 560;
  const chartHeight = 360;

  const paddingLeft = 80;
  const paddingRight = 48;

  const chartTop = title ? 76 : 40;

  const chartBottom =
    chartHeight - (showLabels ? 52 : 30);

  const plotWidth =
    chartWidth - paddingLeft - paddingRight;

  const plotHeight = chartBottom - chartTop;

  const items = data.map((item) => ({
    ...item,
    value: Number.isFinite(item.value)
      ? item.value
      : 0,
  }));

  // Normalize extreme values before calculating
  // the axis range to avoid numeric overflow.

  const scale = Math.max(
    1,
    ...items.map((item) => Math.abs(item.value))
  );

  const normalizedValues = items.map(
    (item) => item.value / scale
  );

  const minimum = Math.min(
    0,
    ...normalizedValues
  );

  const maximum = Math.max(
    0,
    ...normalizedValues
  );

  const axisMinimum =
    minimum === maximum ? 0 : minimum;

  const axisMaximum =
    minimum === maximum ? 1 / scale : maximum;

  const range =
    axisMaximum - axisMinimum;

  const getY = (value: number) =>
    chartBottom -
    ((value - axisMinimum) / range) *
      plotHeight;

  const points = items.map((item, index) => {
    const x =
      items.length <= 1
        ? paddingLeft + plotWidth / 2
        : paddingLeft +
          (index / (items.length - 1)) *
            plotWidth;

    const y = getY(item.value / scale);

    return {
      ...item,
      x,
      y,
    };
  });

  // Reveal the line according to the cumulative
  // distance between adjacent data points.

  const distances: number[] = [];

  let totalLength = 0;

  for (let index = 0; index < points.length; index++) {
    if (index === 0) {
      distances.push(0);
      continue;
    }

    const previous = points[index - 1];
    const current = points[index];

    totalLength += Math.hypot(
      current.x - previous.x,
      current.y - previous.y
    );

    distances.push(totalLength);
  }

  const visibleLength =
    totalLength * progress;

  const linePoints = points
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  const formatValue = (value: number) => {
    const formatted =
      Math.abs(value) >= 1e6
        ? new Intl.NumberFormat("en-US", {
            notation: "compact",
            maximumFractionDigits: 2,
          }).format(value)
        : value.toLocaleString("en-US", {
            maximumFractionDigits: 2,
          });

    return `${prefix}${formatted}${suffix}`;
  };

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  const safeStrokeWidth =
    Number.isFinite(strokeWidth)
      ? Math.min(20, Math.max(1, strokeWidth))
      : 4;

  return (
    <svg
      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
      width={width}
      height={height}
      preserveAspectRatio="none"
      style={{
        display: "block",
        fontFamily: BRAND.fonts.heading,
      }}
    >
      <rect
        width={chartWidth}
        height={chartHeight}
        rx={24}
        fill={backgroundColor}
      />

      {title && (
        <text
          x={chartWidth / 2}
          y={38}
          textAnchor="middle"
          fontSize={28}
          fontWeight={800}
          fill={textColor}
        >
          {title}
        </text>
      )}

      {ticks.map((tick) => {
        const value =
          axisMinimum + range * tick;

        const y = getY(value);

        return (
          <g key={tick}>
            {showGrid && (
              <line
                x1={paddingLeft}
                x2={chartWidth - paddingRight}
                y1={y}
                y2={y}
                stroke={textColor}
                strokeOpacity={0.15}
                strokeDasharray="5 5"
              />
            )}

            {showLabels && (
              <text
                x={paddingLeft - 12}
                y={y + 5}
                textAnchor="end"
                fontSize={14}
                fill={textColor}
                opacity={0.75}
              >
                {formatValue(value * scale)}
              </text>
            )}
          </g>
        );
      })}

      <line
        x1={paddingLeft}
        x2={paddingLeft}
        y1={chartTop}
        y2={chartBottom}
        stroke={textColor}
        strokeOpacity={0.4}
      />

      <line
        x1={paddingLeft}
        x2={chartWidth - paddingRight}
        y1={getY(0)}
        y2={getY(0)}
        stroke={textColor}
        strokeOpacity={0.4}
      />

      {points.length === 0 && (
        <text
          x={chartWidth / 2}
          y={chartTop + plotHeight / 2}
          textAnchor="middle"
          fontSize={24}
          fill={textColor}
        >
          No data
        </text>
      )}

      {points.length > 1 &&
        progress > 0 && (
          <polyline
            points={linePoints}
            fill="none"
            stroke={color}
            strokeWidth={safeStrokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={
              progress < 1
                ? `${totalLength} ${totalLength}`
                : undefined
            }
            strokeDashoffset={
              progress < 1
                ? totalLength - visibleLength
                : undefined
            }
          />
        )}

      {points.map((point, index) => {
        const revealed =
          progress > 0 &&
          visibleLength + 1e-8 >= distances[index];

        return (
          <g key={index}>
            {revealed && showPoints && (
              <circle
                cx={point.x}
                cy={point.y}
                r={Math.max(
                  4,
                  safeStrokeWidth * 1.25
                )}
                fill={color}
                stroke={backgroundColor}
                strokeWidth={2}
              />
            )}

            {revealed && showValues && (
              <text
                x={point.x}
                y={point.y - 14}
                textAnchor="middle"
                fontSize={15}
                fontWeight={800}
                fill={textColor}
                stroke={backgroundColor}
                strokeWidth={3}
                paintOrder="stroke"
              >
                {formatValue(point.value)}
              </text>
            )}

            {showLabels && (
              <text
                x={point.x}
                y={chartBottom + 28}
                textAnchor="middle"
                fontSize={15}
                fill={textColor}
              >
                {point.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};
