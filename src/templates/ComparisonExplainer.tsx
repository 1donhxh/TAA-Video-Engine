
import { AbsoluteFill, Sequence } from "remotion";

import { BRAND } from "../config/brand";
import { GridBackground } from "../components/GridBackground";
import { AnimatedText } from "../components/AnimatedText";
import { ComparisonCard } from "../components/ComparisonCard";
import { AnimatedBarChart } from "../components/AnimatedBarChart";
import { Mascot } from "../components/Mascot";

import type { ComparisonExplainerProps } from "../types/video";

const sceneStyle: React.CSSProperties = {
  alignItems: "center",
  justifyContent: "center",
  padding: 40,
  gap: 35,
  boxSizing: "border-box",
};

export const ComparisonExplainer: React.FC<
  ComparisonExplainerProps
> = ({
  title,
  optionA,
  optionB,
  subtitle = "",
  comparisonLabel,
  prefix = "",
  suffix = "",
  winner,
  conclusion,
}) => {
  const highlightIndex =
    winner === "A" ? 0 : winner === "B" ? 1 : -1;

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

          <div style={{ display: "flex", gap: 20 }}>
            <ComparisonCard
              title={optionA.title}
              value={optionA.value}
              subtitle={subtitle}
              width={290}
              start={15}
            />

            <ComparisonCard
              title={optionB.title}
              value={optionB.value}
              subtitle={subtitle}
              width={290}
              start={25}
            />
          </div>

          <Mascot
            pose="thinking"
            size={150}
            animation="entrance"
            start={35}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 2: Reveal the details */}
      <Sequence from={120} durationInFrames={180}>
        <AbsoluteFill style={sceneStyle}>
          <AnimatedText
            text="LOOK AT THE DETAILS"
            fontSize={52}
            color={BRAND.colors.black}
          />

          <div style={{ display: "flex", gap: 20 }}>
            <ComparisonCard
              title={optionA.title}
              value={optionA.value}
              subtitle={subtitle}
              details={optionA.details}
              start={10}
            />

            <ComparisonCard
              title={optionB.title}
              value={optionB.value}
              subtitle={subtitle}
              details={optionB.details}
              start={25}
            />
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* Scene 3: Actual comparison */}
      <Sequence from={300} durationInFrames={180}>
        <AbsoluteFill style={sceneStyle}>
          <AnimatedText
            text="THE REAL NUMBERS"
            fontSize={55}
            color={BRAND.colors.black}
          />

          <AnimatedBarChart
            title={comparisonLabel}
            data={[
              {
                label: optionA.title,
                value: optionA.total,
              },
              {
                label: optionB.title,
                value: optionB.total,
              },
            ]}
            prefix={prefix}
            suffix={suffix}
            highlightIndex={highlightIndex}
            start={15}
            duration={60}
          />

          <Mascot
            pose="explaining"
            size={180}
            animation="entrance"
            start={35}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 4: Conclusion */}
      <Sequence from={480} durationInFrames={120}>
        <AbsoluteFill style={sceneStyle}>
          <AnimatedText
            text={
              winner === "tie"
                ? "IT'S A TIE!"
                : winner === "A"
                  ? `${optionA.title} WINS!`
                  : winner === "B"
                    ? `${optionB.title} WINS!`
                    : "THE RESULT"
            }
            fontSize={72}
            color={BRAND.colors.black}
            animation="scale"
          />

          <AnimatedText
            text={conclusion}
            fontSize={48}
            color={BRAND.colors.black}
            start={20}
          />

          <Mascot
            pose="eureka"
            animation="bounce"
            size={180}
            start={30}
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
