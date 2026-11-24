
import { useCurrentFrame } from "remotion";
import { BRAND } from "../config/brand";
import { fadeIn } from "../animations/fadeIn";
import { slideIn } from "../animations/slideIn";

type CreditCardProps = {
  bankName?: string;
  cardholder?: string;
  lastFour?: string;
  color?: string;
  accentColor?: string;
  width?: number;
  start?: number;
  rotation?: number;
};

export const CreditCard: React.FC<CreditCardProps> = ({
  bankName = "EXAMPLE BANK",
  cardholder = "CARDHOLDER",
  lastFour = "2048",
  color = BRAND.colors.navy,
  accentColor = BRAND.colors.yellow,
  width = 520,
  start = 0,
  rotation = 0,
}) => {
  const frame = useCurrentFrame();

  const opacity = fadeIn(frame, start, 25);
  const y = slideIn(frame, start, 25, 100);

  return (
    <div
      style={{
        width,
        opacity,
        transform: `translateY(${y}px) rotate(${rotation}deg)`,
      }}
    >
      <svg
        viewBox="0 0 500 315"
        width="100%"
        style={{ display: "block" }}
      >
        {/* Card body */}
        <rect
          width={500}
          height={315}
          rx={25}
          fill={color}
        />

        {/* Decorative circles */}
        <circle
          cx={440}
          cy={35}
          r={100}
          fill="white"
          opacity={0.04}
        />

        {/* Bank name */}
        <text
          x={30}
          y={45}
          fill="white"
          fontSize={24}
          fontWeight={800}
          fontFamily={BRAND.fonts.heading}
        >
          {bankName}
        </text>

        {/* Card chip */}
        <rect
          x={30}
          y={90}
          width={75}
          height={58}
          rx={10}
          fill={accentColor}
        />

        <path
          d="M30 110 H105 M30 130 H105 M55 90 V148 M80 90 V148"
          stroke="#000000"
          strokeWidth={2}
          opacity={0.25}
        />

        {/* Masked card number */}
        <text
          x={30}
          y={205}
          fill="white"
          fontSize={30}
          fontFamily="monospace"
          letterSpacing={3}
        >
          {`•••• •••• •••• ${lastFour}`}
        </text>

        {/* Cardholder */}
        <text
          x={30}
          y={270}
          fill="white"
          fontSize={18}
          fontWeight={700}
          fontFamily={BRAND.fonts.body}
        >
          {cardholder}
        </text>

        {/* Fictional payment network */}
        <circle
          cx={425}
          cy={265}
          r={25}
          fill={BRAND.colors.red}
        />

        <circle
          cx={455}
          cy={265}
          r={25}
          fill={accentColor}
          opacity={0.85}
        />
      </svg>
    </div>
  );
};
