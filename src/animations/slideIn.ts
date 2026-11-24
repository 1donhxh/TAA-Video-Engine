
import { interpolate, Easing } from "remotion";

export const slideIn = (
  frame: number,
  start: number = 0,
  duration: number = 20,
  distance: number = 100
): number => {
  return interpolate(
    frame,
    [start, start + duration],
    [distance, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }
  );
};
