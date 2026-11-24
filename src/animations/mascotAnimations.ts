
import { spring } from "remotion";

export const idleMovement = (
  frame: number,
  fps: number
): number => {
  return Math.sin((frame / fps) * Math.PI * 2) * 3;
};

export const bounceMovement = (
  frame: number,
  fps: number
): number => {
  return -Math.abs(
    Math.sin((frame / fps) * Math.PI * 2)
  ) * 18;
};

export const blinkScale = (
  frame: number,
  fps: number
): number => {
  const cycle = frame % (fps * 4);

  if (cycle >= fps * 4 - 4) {
    return 0.1;
  }

  return 1;
};

export const mascotEntrance = (
  frame: number,
  fps: number,
  start: number
): number => {
  return spring({
    frame: Math.max(0, frame - start),
    fps,
    config: {
      damping: 15,
      stiffness: 110,
    },
  });
};
