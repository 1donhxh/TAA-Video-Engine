export type VideoSourceTrim = {
  sourceStart?: number;
  sourceEnd?: number;
  animationOffset?: number;
};

/** Translate source seconds to composition frames for both preview and export. */
export function getVideoClipTiming(
  trim: VideoSourceTrim,
  sourceDuration: number,
  fps: number,
  timelineFrames: number,
) {
  const start = trim.sourceStart ?? 0;
  const end = trim.sourceEnd ?? sourceDuration;
  if (!Number.isFinite(sourceDuration) || !Number.isFinite(start) || !Number.isFinite(end)
      || start < 0 || end <= start || end > sourceDuration
      || !Number.isFinite(fps) || fps <= 0
      || !Number.isSafeInteger(timelineFrames) || timelineFrames <= 0) {
    throw new Error("Invalid video clip trim or timeline duration.");
  }

  const offset = trim.animationOffset ?? 0;
  if (!Number.isSafeInteger(offset) || offset < 0) {
    throw new Error("Invalid video clip trim offset.");
  }
  const trimBefore = Math.round(start * fps) + offset;
  const trimAfter = Math.round(end * fps);
  if (trimAfter <= Math.round(start * fps)) {
    throw new Error("The video trim must span at least one composition frame.");
  }

  return {
    trimBefore,
    trimAfter,
    durationInFrames: Math.max(0, Math.min(timelineFrames, trimAfter - trimBefore)),
  };
}
