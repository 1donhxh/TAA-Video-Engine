
import {
  AbsoluteFill,
  Sequence,
} from "remotion";

import { BRAND } from "../config/brand";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { AnimatedText } from "../components/AnimatedText";
import { Mascot } from "../components/Mascot";

export const ComponentShowcase: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: BRAND.colors.ivory,
        fontFamily: BRAND.fonts.heading,
        alignItems: "center",
        padding: 50,
      }}
    >
      {/* Channel branding */}
      <div
        style={{
          position: "absolute",
          top: 70,
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: 4,
          color: BRAND.colors.black,
        }}
      >
        THE ANIMATED ANSWER
      </div>

      {/* Scene 1: Introduction */}
      <Sequence from={0} durationInFrames={90}>
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            gap: 35,
          }}
        >
          <AnimatedText
            text="DID YOU KNOW?"
            fontSize={65}
            color={BRAND.colors.black}
            animation="scale"
          />

          <Mascot
            pose="thinking"
            animation="entrance"
            size={380}
            glasses={true}
            start={15}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 2: Animated counter */}
      <Sequence from={90} durationInFrames={90}>
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            gap: 25,
          }}
        >
          <AnimatedText
            text="IMAGINE SAVING"
            fontSize={48}
            color={BRAND.colors.black}
          />

          <AnimatedCounter
            to={1000}
            prefix="$"
            duration={45}
            color={BRAND.colors.green}
            fontSize={150}
          />

          <AnimatedText
            text="EVERY YEAR"
            fontSize={45}
            start={20}
            color={BRAND.colors.black}
          />

          <Mascot
            pose="surprised"
            animation="entrance"
            size={300}
            start={30}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 3: Eureka */}
      <Sequence from={180} durationInFrames={90}>
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            gap: 30,
          }}
        >
          <Mascot
            pose="eureka"
            animation="bounce"
            size={400}
            glasses={true}
            lightbulb={true}
          />

          <AnimatedText
            text="KNOWLEDGE IS POWER."
            fontSize={55}
            color={BRAND.colors.black}
            animation="slide"
            start={15}
          />

          <AnimatedText
            text="THE ANIMATED ANSWER"
            fontSize={24}
            color={BRAND.colors.black}
            animation="fade"
            start={40}
          />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};
