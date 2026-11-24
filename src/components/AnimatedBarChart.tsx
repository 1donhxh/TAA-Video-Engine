
import {
  useCurrentFrame,
  interpolate,
  Easing,
} from "remotion";

import { BRAND } from "../config/brand";

type ChartItem = {
  label: string;
  value: number;
  color?: string;
};

type AnimatedBarChartProps = {
  title?: string;
  data: ChartItem[];
  width?: number;
  height?: number;
  start?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  highlightIndex?: number;
};

export const AnimatedBarChart: React.FC<
  AnimatedBarChartProps
> = ({
  title = "",
  data,
  width = 620,
  height = 450,
  start = 0,
  duration = 40,
  prefix = "",
  suffix = "",
  highlightIndex = -1,
}) => {
  const frame = useCurrentFrame();

  const maxValue = Math.max(
    ...data.map((item) => item.value),
    1
  );

  const chartTop = 80;
  const chartBottom = height - 60;
  const chartHeight = chartBottom - chartTop;

  const padding = 35;
  const chartWidth = width - padding * 2;
  const slotWidth = chartWidth / Math.max(data.length, 1);
  const barWidth = slotWidth * 0.6;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      style={{ fontFamily: BRAND.fonts.heading }}
    >
      <rect
        width={width}
        height={height}
        rx={24}
        fill={BRAND.colors.navy}
      />

      <text
        x={width / 2}
        y={40}
        textAnchor="middle"
        fontSize={28}
        fontWeight={800}
        fill={BRAND.colors.white}
      >
        {title}
      </text>

      {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
        <line
          key={tick}
          x1={padding}
          x2={width - padding}
          y1={chartBottom - chartHeight * tick}
          y2={chartBottom - chartHeight * tick}
          stroke="#FFFFFF"
          strokeOpacity={0.12}
          strokeDasharray="5 5"
        />
      ))}

      {data.map((item, index) => {
        const barStart = start + index * 5;

        const progress = interpolate(
          frame,
          [barStart, barStart + Math.max(1, duration)],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.cubic),
          }
        );

        const value = Math.max(0, item.value);

        const barHeight =
          (value / maxValue) * chartHeight * progress;

        const x =
          padding +
          slotWidth * index +
          (slotWidth - barWidth) / 2;

        const barColor =
          item.color ??
          (index === highlightIndex
            ? BRAND.colors.yellow
            : BRAND.colors.muted);

        return (
          <g key={index}>
            <rect
              x={x}
              y={chartBottom - barHeight}
              width={barWidth}
              height={barHeight}
              rx={6}
              fill={barColor}
            />

            <text
              x={x + barWidth / 2}
              y={chartBottom - barHeight - 12}
              textAnchor="middle"
              fontSize={22}
              fontWeight={800}
              fill={BRAND.colors.white}
            >
              {prefix}
              {Math.round(value * progress).toLocaleString("en-US")}
              {suffix}
            </text>

            <text
              x={x + barWidth / 2}
              y={chartBottom + 32}
              textAnchor="middle"
              fontSize={20}
              fill={BRAND.colors.white}
            >
              {item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
