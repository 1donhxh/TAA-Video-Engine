
import React from "react";
import {
  useCurrentFrame,
  interpolate,
  Easing,
} from "remotion";

import { BRAND } from "../config/brand";
import type { PieChartElement } from "../types/scene";

type AnimatedPieChartProps = Omit<
  PieChartElement,
  "id" | "type" | "position"
>;

const PALETTE = [
  "#FBC32E",
  "#22C55E",
  "#94A3B8",
  "#3B82F6",
  "#C8103D",
  "#A855F7",
  "#F97316",
  "#14B8A6",
];

const TAU = Math.PI * 2;

export const AnimatedPieChart: React.FC<
  AnimatedPieChartProps
> = ({
  title = "",
  data,
  width = 560,
  height = 480,
  start = 0,
  duration = 30,
  backgroundColor = BRAND.colors.navy,
  textColor = BRAND.colors.white,
  showLabels = true,
  showLegend = true,
  showPercentages = true,
  innerRadius = 0,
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
  const chartHeight = 480;

  const items = data.map((item, index) => ({
    ...item,
    value: Number.isFinite(item.value)
      ? Math.max(0, item.value)
      : 0,
    color: item.color ?? PALETTE[index % PALETTE.length],
  }));

  const maxValue = Math.max(
    0,
    ...items.map((item) => item.value)
  );

  const total = items.reduce(
    (sum, item) =>
      sum + (maxValue > 0 ? item.value / maxValue : 0),
    0
  );

  const ratio = Number.isFinite(innerRadius)
    ? Math.min(0.8, Math.max(0, innerRadius))
    : 0;

  const legendColumns = 2;
  const legendRows = Math.ceil(
    items.length / legendColumns
  );

  const legendHeight = showLegend
    ? legendRows * 28 + 20
    : 0;

  const top = title ? 65 : 20;

  const availableHeight = Math.max(
    20,
    chartHeight - top - legendHeight - 20
  );

  const radius = Math.max(
    10,
    Math.min(
      chartWidth / 2 - 30,
      availableHeight / 2 - 10
    )
  );

  const cx = chartWidth / 2;
  const cy = top + availableHeight / 2;

  const inner = radius * ratio;
  const ringRadius = (radius + inner) / 2;
  const ringWidth = radius - inner;
  const circumference = TAU * ringRadius;

  let cumulative = 0;

  const segments = items.map((item) => {
    const fraction =
      total > 0 && maxValue > 0
        ? item.value / maxValue / total
        : 0;

    const segmentStart = cumulative;
    cumulative += fraction;

    return {
      ...item,
      fraction,
      segmentStart,
    };
  });

  const formatPercentage = (fraction: number) =>
    `${(fraction * 100).toFixed(1)}%`;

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
          x={cx}
          y={38}
          textAnchor="middle"
          fontSize={28}
          fontWeight={800}
          fill={textColor}
        >
          {title}
        </text>
      )}

      {total <= 0 ? (
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={24}
          fill={textColor}
        >
          No data
        </text>
      ) : (
        segments.map((item, index) => {
          if (item.fraction <= 0) return null;

          const visibleFraction = Math.max(
            0,
            Math.min(
              item.fraction,
              progress - item.segmentStart
            )
          );

          if (visibleFraction <= 0) return null;

          const length =
            visibleFraction * circumference;

          const offset =
            -item.segmentStart * circumference;

          const angle =
            (item.segmentStart + item.fraction / 2) *
              TAU -
            Math.PI / 2;

          const labelRadius =
            ratio > 0
              ? ringRadius
              : radius * 0.65;

          const labelX =
            cx + Math.cos(angle) * labelRadius;

          const labelY =
            cy + Math.sin(angle) * labelRadius;

          const fullyVisible =
            visibleFraction >= item.fraction - 1e-8;

          const label = [
            showLabels ? item.label : "",
            showPercentages
              ? formatPercentage(item.fraction)
              : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <g key={index}>
              <circle
                cx={cx}
                cy={cy}
                r={ringRadius}
                fill="none"
                stroke={item.color}
                strokeWidth={ringWidth}
                strokeDasharray={
                  `${length} ${circumference}`
                }
                strokeDashoffset={offset}
                transform={
                  `rotate(-90 ${cx} ${cy})`
                }
              />

              {fullyVisible &&
                item.fraction >= 0.12 &&
                label && (
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={15}
                    fontWeight={800}
                    fill={textColor}
                    stroke="#101827"
                    strokeWidth={3}
                    paintOrder="stroke"
                  >
                    {label}
                  </text>
                )}
            </g>
          );
        })
      )}

      {showLegend &&
        segments.map((item, index) => {
          const column = index % legendColumns;
          const row = Math.floor(
            index / legendColumns
          );

          const x =
            28 + column * (chartWidth / 2);

          const y =
            chartHeight -
            legendHeight +
            18 +
            row * 28;

          return (
            <g key={index}>
              <rect
                x={x}
                y={y - 12}
                width={16}
                height={16}
                rx={4}
                fill={item.color}
              />

              <text
                x={x + 25}
                y={y}
                fontSize={16}
                fill={textColor}
              >
                {item.label}
                {showPercentages
                  ? ` (${formatPercentage(item.fraction)})`
                  : ""}
              </text>
            </g>
          );
        })}
    </svg>
  );
};
