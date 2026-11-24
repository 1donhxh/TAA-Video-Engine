
import { useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND } from "../config/brand";
import type { MascotProps, MascotPose } from "../types/mascot";

import {
  idleMovement,
  bounceMovement,
  blinkScale,
  mascotEntrance,
} from "../animations/mascotAnimations";

const armPoses: Record<MascotPose, string> = {
  idle:
    "M83 115 Q65 145 57 180 M117 115 Q135 145 143 180",

  thinking:
    "M83 115 L60 150 L82 171 M117 115 L139 144 L119 94",

  surprised:
    "M83 115 L60 140 L39 108 M117 115 L140 140 L161 108",

  eureka:
    "M83 115 L57 90 L36 60 M117 115 L143 90 L164 60",

  explaining:
    "M83 115 L58 142 L30 130 M117 115 L146 115 L177 90",

  pointing:
    "M83 115 Q65 145 57 180 M117 115 L146 99 L184 99",
};

export const Mascot: React.FC<MascotProps> = ({
  pose = "idle",
  animation = "idle",
  size = 180,
  glasses = true,
  lightbulb = false,
  start = 0,
  facing = "right",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localFrame = Math.max(0, frame - start);

  const body = BRAND.mascot.bodyColor;
  const eyes = BRAND.mascot.eyeColor;
  const gold = BRAND.mascot.lightbulbColor;

  const movement =
    animation === "bounce"
      ? bounceMovement(localFrame, fps)
      : animation === "idle"
        ? idleMovement(localFrame, fps)
        : 0;

  const scale =
    animation === "entrance"
      ? mascotEntrance(frame, fps, start)
      : 1;

  const blink = blinkScale(localFrame, fps);
  const showBulb = lightbulb || pose === "eureka";

  const legs =
    pose === "eureka" || pose === "surprised"
      ? "M90 178 L73 244 L59 244 M110 178 L127 244 L141 244"
      : "M90 178 L86 244 L72 244 M110 178 L114 244 L128 244";

  return (
    <div
      style={{
        width: size,
        opacity: frame < start ? 0 : 1,
        transform: `translateY(${movement}px) scale(${scale})`,
      }}
    >
      <svg
        viewBox="0 0 200 280"
        width="100%"
        style={{
          transform:
            facing === "left" ? "scaleX(-1)" : "none",
        }}
      >
        {/* Legs */}
        <path
          d={legs}
          stroke={body}
          strokeWidth={15}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Arms */}
        <path
          d={armPoses[pose]}
          stroke={body}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Torso */}
        <rect
          x={78}
          y={98}
          width={44}
          height={86}
          rx={19}
          fill={body}
        />

        {/* Head */}
        <circle cx={100} cy={68} r={35} fill={body} />

        {/* Eyes */}
        {pose === "eureka" ? (
          <path
            d="M80 70 Q85 57 90 70 M110 70 Q115 57 120 70"
            stroke={eyes}
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
          />
        ) : (
          <>
            <ellipse
              cx={85}
              cy={67}
              rx={4}
              ry={7 * blink}
              fill={eyes}
            />
            <ellipse
              cx={115}
              cy={67}
              rx={4}
              ry={7 * blink}
              fill={eyes}
            />
          </>
        )}

        {/* Signature glasses */}
        {glasses && (
          <g
            fill="none"
            stroke={BRAND.mascot.glassesColor}
            strokeWidth={3.5}
            strokeLinecap="round"
          >
            <rect
              x={72}
              y={54}
              width={25}
              height={25}
              rx={7}
            />
            <rect
              x={103}
              y={54}
              width={25}
              height={25}
              rx={7}
            />
            <path d="M97 63 H103" />
            <path d="M65 59 L72 62 M128 62 L135 59" />
          </g>
        )}

        {/* Eureka lightbulb */}
        {showBulb && (
          <g>
            <circle cx={100} cy={14} r={13} fill={gold} />

            <rect
              x={94}
              y={24}
              width={12}
              height={8}
              rx={3}
              fill={body}
            />

            <path
              d="M80 7 L71 3 M120 7 L129 3 M79 20 L70 24 M121 20 L130 24"
              stroke={gold}
              strokeWidth={3}
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
