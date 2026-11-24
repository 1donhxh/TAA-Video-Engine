
import { spring } from "remotion";

export const scaleIn = (
  frame: number,
  fps: number,
  start: number = 0
): number => {
  return spring({
    frame: Math.max(0, frame - start),
    fps,
    config: {
      damping: 18,
      stiffness: 120,
      mass: 1,
    },
  });
};
