
import { interpolate, Easing } from "remotion";

export const fadeIn = (
  frame: number,
  start: number = 0,
  duration: number = 20
): number => {
  return interpolate(
    frame,
    [start, start + duration],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }
  );
};
