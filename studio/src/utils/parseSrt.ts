import type { CaptionCue } from "@engine/types/audio";

export function parseSrt(input: string): CaptionCue[] {
    const text = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
    if (!text) throw new Error("The subtitle file is empty.");
    const stamp = "(\\d{2,}):(\\d{2}):(\\d{2})[,.](\\d{3})";
    const range = new RegExp(`^${stamp}\\s*-->\\s*${stamp}(?:\\s+.*)?$`);
    const toSeconds = (parts: string[]) => {
        const [hours, minutes, seconds, milliseconds] = parts.map(Number);
        if (minutes > 59 || seconds > 59) return NaN;
        return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000;
    };
    return text.split(/\n[ \t]*\n+/).map((block, index) => {
        const lines = block.split("\n");
        if (/^\s*\d+\s*$/.test(lines[0])) lines.shift();
        const times = lines.shift()?.trim().match(range);
        const text = lines.join(" ").trim();
        const start = times ? toSeconds(times.slice(1, 5)) : NaN;
        const end = times ? toSeconds(times.slice(5, 9)) : NaN;
        if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || !text) {
            throw new Error(`Invalid subtitle cue ${index + 1}.`);
        }
        return { start, end, text };
    }).sort((a, b) => a.start - b.start);
}
