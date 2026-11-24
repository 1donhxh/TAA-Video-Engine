
import { AbsoluteFill, Sequence } from "remotion";

import { BRAND } from "../config/brand";
import { AnimatedText } from "../components/AnimatedText";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { Mascot } from "../components/Mascot";
import { CreditCard } from "../components/CreditCard";
import { GridBackground } from "../components/GridBackground";

import type { FinancialExplainerProps } from "../types/video";

const sceneStyle: React.CSSProperties = {
  alignItems: "center",
  justifyContent: "center",
  padding: 45,
  gap: 30,
  boxSizing: "border-box",
};

export const FinancialExplainer: React.FC<
  FinancialExplainerProps
> = ({
  title,
  statistic,
  prefix = "",
  suffix = "",
  statisticLabel,
  explanation,
  conclusion,
  bankName = "EXAMPLE BANK",
}) => {
  return (
  <AbsoluteFill
    style={{
      fontFamily: BRAND.fonts.heading,
    }}
  >
    <GridBackground />

    {/* Scene 1: Hook */}
      <Sequence from={0} durationInFrames={120}>
        <AbsoluteFill style={sceneStyle}>
          <AnimatedText
            text={title}
            fontSize={65}
            color={BRAND.colors.black}
            animation="scale"
          />

          <Mascot
            pose="thinking"
            animation="entrance"
            size={380}
            start={15}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 2: Main statistic */}
      <Sequence from={120} durationInFrames={150}>
        <AbsoluteFill style={sceneStyle}>
          <AnimatedCounter
            to={statistic}
            prefix={prefix}
            suffix={suffix}
            fontSize={145}
            color={BRAND.colors.red}
            duration={60}
          />

          <AnimatedText
            text={statisticLabel}
            fontSize={42}
            color={BRAND.colors.black}
            start={15}
          />

          <CreditCard
            bankName={bankName}
            width={520}
            start={30}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 3: Explanation */}
      <Sequence from={270} durationInFrames={180}>
        <AbsoluteFill style={sceneStyle}>
          <Mascot
            pose="explaining"
            animation="entrance"
            size={340}
          />

          <AnimatedText
            text={explanation}
            fontSize={48}
            color={BRAND.colors.black}
            start={20}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 4: Conclusion */}
      <Sequence from={450} durationInFrames={150}>
        <AbsoluteFill style={sceneStyle}>
          <Mascot
            pose="eureka"
            animation="bounce"
            size={400}
          />

          <AnimatedText
            text={conclusion}
            fontSize={55}
            color={BRAND.colors.black}
            start={15}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Persistent channel branding */}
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
