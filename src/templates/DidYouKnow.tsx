
import { AbsoluteFill, Sequence } from "remotion";

import { BRAND } from "../config/brand";
import { GridBackground } from "../components/GridBackground";
import { AnimatedText } from "../components/AnimatedText";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { Mascot } from "../components/Mascot";

import type { DidYouKnowProps } from "../types/video";

const sceneStyle: React.CSSProperties = {
  alignItems: "center",
  justifyContent: "center",
  padding: 50,
  gap: 35,
  boxSizing: "border-box",
};

export const DidYouKnow: React.FC<DidYouKnowProps> = ({
  title,
  fact,
  explanation,
  conclusion,
  statistic,
  prefix = "",
  suffix = "",
}) => {
  return (
    <AbsoluteFill
      style={{ fontFamily: BRAND.fonts.heading }}
    >
      <GridBackground />

      {/* Scene 1: Hook */}
      <Sequence from={0} durationInFrames={120}>
        <AbsoluteFill style={sceneStyle}>
          <AnimatedText
            text="DID YOU KNOW?"
            fontSize={35}
            color={BRAND.colors.red}
            animation="slide"
          />

          <AnimatedText
            text={title}
            fontSize={70}
            color={BRAND.colors.black}
            animation="scale"
            start={15}
          />

          <Mascot
            pose="thinking"
            size={160}
            animation="entrance"
            start={30}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 2: Reveal the fact */}
      <Sequence from={120} durationInFrames={150}>
        <AbsoluteFill style={sceneStyle}>
          {statistic !== undefined && (
            <AnimatedCounter
              to={statistic}
              prefix={prefix}
              suffix={suffix}
              color={BRAND.colors.red}
              fontSize={110}
              duration={60}
            />
          )}

          <AnimatedText
            text={fact}
            fontSize={52}
            color={BRAND.colors.black}
            start={20}
          />

          <Mascot
            pose="surprised"
            size={150}
            animation="entrance"
            start={35}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 3: Explanation */}
      <Sequence from={270} durationInFrames={210}>
        <AbsoluteFill style={sceneStyle}>
          <AnimatedText
            text="HERE'S WHY"
            fontSize={40}
            color={BRAND.colors.red}
          />

          <AnimatedText
            text={explanation}
            fontSize={48}
            color={BRAND.colors.black}
            start={20}
          />

          <div
            style={{
              position: "absolute",
              bottom: 110,
              right: 55,
            }}
          >
            <Mascot
              pose="explaining"
              size={150}
              animation="entrance"
              start={35}
            />
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* Scene 4: Takeaway */}
      <Sequence from={480} durationInFrames={120}>
        <AbsoluteFill style={sceneStyle}>
          <Mascot
            pose="eureka"
            size={180}
            animation="bounce"
          />

          <AnimatedText
            text={conclusion}
            fontSize={55}
            color={BRAND.colors.black}
            animation="scale"
            start={15}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Channel branding */}
      <div
        style={{
          position: "absolute",
          top: 65,
          width: "100%",
          textAlign: "center",
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: 4,
          color: BRAND.colors.black,
        }}
      >
        THE ANIMATED ANSWER
      </div>
    </AbsoluteFill>
  );
};
