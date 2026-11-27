
import type { BackgroundConfig } from "./engine";
import type { VectorShapeId } from "../config/vectorShapes";
import type { MascotProps } from "./mascot";
import type { CaptionConfig } from "./audio";
import type {
  AudioConfig,
  SoundEffectConfig,
  RecordedNarration,
} from "./audio";

export type ElementPosition = {
  x: number;
  y: number;
};

export type BaseElement = {
  id: string;
  name?: string;
  locked?: boolean;
  hidden?: boolean;
  transform?: ElementTransform;
  position: ElementPosition;
  start?: number;
  end?: number;
  animationOffset?: number;
  zIndex?: number;
  width?: number;
};

export type ElementTransform = {
  scale: number;
  rotation: number;
};

export type TextElement = BaseElement & {
  type: "text";
  text: string;
  fontSize?: number;
  color?: string;
  fontWeight?: number;
  animation?: "fade" | "slide" | "scale";
  align?: "left" | "center" | "right";
  duration?: number;
};

export type CounterElement = BaseElement & {
  type: "counter";
  from?: number;
  to: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  fontSize?: number;
  color?: string;
  duration?: number;
};

export type MascotElement = BaseElement &
  MascotProps & {
    type: "mascot";
  };

export type ImageElement = BaseElement & {
  type: "image";
  src: string;
  height?: number;
  opacity?: number;
  rotation?: number;
  duration?: number;
};

export type ShapeElement = BaseElement & {
  type: "shape";
  shape: "rectangle" | "circle" | "line" | VectorShapeId;
  height?: number;
  color?: string;
  borderRadius?: number;
  rotation?: number;
  duration?: number;
};

export type CreditCardElement = BaseElement & {
  type: "credit-card";
  bankName?: string;
  cardholder?: string;
  lastFour?: string;
  color?: string;
  accentColor?: string;
  rotation?: number;
};

export type BarChartElement = BaseElement & {
  type: "bar-chart";
  title?: string;
  data: {
    label: string;
    value: number;
    color?: string;
  }[];
  height?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  highlightIndex?: number;
};

export type SceneElement =
  | TextElement
  | CounterElement
  | MascotElement
  | ImageElement
  | ShapeElement
  | CreditCardElement
  | BarChartElement;

export type SceneConfig = {
  id: string;
  name: string;
  durationInSeconds: number;
  background?: BackgroundConfig;
  elements: SceneElement[];
  narration?: string;
  recordedNarration?: RecordedNarration;
  timingMode?: "auto" | "fixed";
  minimumDuration?: number;
  narrationPadding?: number;
  captions?: CaptionConfig;
  soundEffects?: SoundEffectConfig[];
};

export type DynamicVideoConfig = {
  id: string;
  title: string;
  version: string;
  settings: {
    width: number;
    height: number;
    fps: number;
    background: BackgroundConfig;
    captions?: CaptionConfig;
    audio?: AudioConfig;
  };
  scenes: SceneConfig[];
};

export type TimelineScene = {
  scene: SceneConfig;
  startFrame: number;
  durationInFrames: number;
  endFrame: number;
};
