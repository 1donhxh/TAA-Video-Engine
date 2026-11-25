import type { CaptionCue, CaptionGroup } from "../types/audio";

export function fitRecordedCaptions(cues: CaptionCue[], from: number, to: number): CaptionGroup[] {
    return cues.flatMap((cue) => {
        const start = Math.max(cue.start, from) - from;
        const end = Math.min(cue.end, to) - from;
        if (end <= start) return [];
        return [{ start, end, words: [{ text: cue.text, start, end }] }];
    });
}
