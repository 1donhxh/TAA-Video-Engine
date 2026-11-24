
export type MascotPose =
  | "idle"
  | "thinking"
  | "surprised"
  | "eureka"
  | "explaining"
  | "pointing";

export type MascotAnimation =
  | "none"
  | "idle"
  | "bounce"
  | "entrance";

export type MascotProps = {
  pose?: MascotPose;
  animation?: MascotAnimation;
  size?: number;
  glasses?: boolean;
  lightbulb?: boolean;
  start?: number;
  facing?: "left" | "right";
};
