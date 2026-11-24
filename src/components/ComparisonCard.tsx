
import { useCurrentFrame } from "remotion";
import { BRAND } from "../config/brand";
import { fadeIn } from "../animations/fadeIn";
import { slideIn } from "../animations/slideIn";

type ComparisonCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  details?: string[];
  highlighted?: boolean;
  highlightLabel?: string;
  color?: string;
  valueColor?: string;
  width?: number;
  start?: number;
};

export const ComparisonCard: React.FC<ComparisonCardProps> = ({
  title,
  value,
  subtitle = "",
  details = [],
  highlighted = false,
  highlightLabel = "BETTER VALUE",
  color = BRAND.colors.navy,
  valueColor = BRAND.colors.yellow,
  width = 290,
  start = 0,
}) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        width,
        boxSizing: "border-box",
        minHeight: 350,
        padding: 24,
        backgroundColor: color,
        borderRadius: 24,
        border: `4px solid ${
          highlighted ? BRAND.colors.green : "transparent"
        }`,
        fontFamily: BRAND.fonts.heading,
        color: BRAND.colors.white,
        textAlign: "center",
        opacity: fadeIn(frame, start, 20),
        transform: `translateY(${slideIn(
          frame, start, 20, 80
        )}px)`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 16,
      }}
    >
      <div style={{ fontSize: 28, fontWeight: 800 }}>
        {title}
      </div>

      <div
        style={{
          fontSize: 72,
          fontWeight: 900,
          color: valueColor,
        }}
      >
        {value}
      </div>

      <div style={{ fontSize: 20 }}>
        {subtitle}
      </div>

      <div
        style={{
          width: "100%",
          height: 2,
          backgroundColor: "#FFFFFF30",
        }}
      />

      {details.map((detail, index) => (
        <div key={index} style={{ fontSize: 22 }}>
          {detail}
        </div>
      ))}

      {highlighted && (
        <div
          style={{
            marginTop: "auto",
            backgroundColor: BRAND.colors.green,
            color: BRAND.colors.navy,
            padding: "12px 16px",
            borderRadius: 10,
            fontSize: 16,
            fontWeight: 900,
          }}
        >
          {highlightLabel}
        </div>
      )}
    </div>
  );
};
