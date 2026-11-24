
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Easing,
} from "remotion";

export const MyComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headingScale = spring({
    frame,
    fps,
    config: {
      damping: 18,
      stiffness: 120,
    },
  });

  const percentage = Math.round(
    interpolate(frame, [10, 50], [0, 68], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    })
  );

  const cardOpacity = interpolate(
    frame,
    [45, 65],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const cardY = interpolate(
    frame,
    [45, 65],
    [100, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#EDEEF1",
        fontFamily: "Arial, sans-serif",
        alignItems: "center",
        justifyContent: "center",
        color: "#20242C",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 100,
          fontSize: 20,
          fontWeight: 700,
          letterSpacing: 5,
        }}
      >
        THE ANIMATED ANSWER
      </div>

      <div
        style={{
          fontSize: 48,
          fontWeight: 900,
          transform: `scale(${headingScale})`,
        }}
      >
        UP TO
      </div>

      <div
        style={{
          fontSize: 210,
          fontWeight: 900,
          color: "#C8103D",
          lineHeight: 1,
          letterSpacing: -10,
        }}
      >
        {percentage}%
      </div>

      <div
        style={{
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 3,
          marginTop: 15,
        }}
      >
        ANNUAL INTEREST RATE
      </div>

      <div
        style={{
          width: 490,
          height: 290,
          borderRadius: 25,
          background:
            "linear-gradient(135deg, #40434B, #15161B)",
          color: "white",
          padding: 35,
          boxSizing: "border-box",
          marginTop: 65,
          opacity: cardOpacity,
          transform: `translateY(${cardY}px)`,
          boxShadow: "0 15px 30px #00000030",
        }}
      >
        <div
          style={{
            fontSize: 24,
            fontWeight: 700,
            letterSpacing: 3,
          }}
        >
          EXAMPLE BANK
        </div>

        <div
          style={{
            width: 65,
            height: 48,
            borderRadius: 8,
            backgroundColor: "#D5B76A",
            marginTop: 35,
          }}
        />

        <div
          style={{
            fontSize: 26,
            letterSpacing: 5,
            marginTop: 30,
          }}
        >
          •••• •••• •••• 1234
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 100,
          fontSize: 18,
          color: "#666666",
          letterSpacing: 3,
        }}
      >
        ILLUSTRATIVE EXAMPLE
      </div>
    </AbsoluteFill>
  );
};
