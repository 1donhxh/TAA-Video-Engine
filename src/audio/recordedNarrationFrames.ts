import type { RecordedNarration } from "../types/audio";

export function recordedNarrationFrames(recording: RecordedNarration, fps: number) {
    const sourceFrames = Math.max(1, Math.ceil(recording.durationInSeconds * fps));
    const from = Math.max(0, Math.min(sourceFrames - 1, Math.round((recording.trimIn ?? 0) * fps)));
    const to = Math.max(from + 1, Math.min(sourceFrames,
        recording.trimOut === undefined ? sourceFrames : Math.round(recording.trimOut * fps)));
    return { from, to, sourceFrames };
}
