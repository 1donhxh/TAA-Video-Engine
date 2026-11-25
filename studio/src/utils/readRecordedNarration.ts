import type { RecordedNarration } from "@engine/types/audio";

const mediaTypes: Record<string, string> = {
    mp3: "mpeg", wav: "wav", m4a: "mp4", ogg: "ogg", aac: "aac", webm: "webm",
};

export async function readRecordedNarration(file: File): Promise<RecordedNarration> {
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!Object.hasOwn(mediaTypes, extension)) throw new Error("Choose an MP3, WAV, M4A, OGG, AAC or WebM audio file.");
    if (!file.size || file.size > 3 * 1024 * 1024) throw new Error("Choose an audio file up to 3 MB.");

    const audioFile = new Blob([file], { type: `audio/${mediaTypes[extension]}` });
    const url = URL.createObjectURL(audioFile);
    const audio = new Audio();
    try {
        const durationInSeconds = await new Promise<number>((resolve, reject) => {
            const timeout = window.setTimeout(() => reject(new Error("Audio metadata took too long to load.")), 10000);
            audio.onloadedmetadata = () => { window.clearTimeout(timeout); resolve(audio.duration); };
            audio.onerror = () => { window.clearTimeout(timeout); reject(new Error("The browser could not read this audio file.")); };
            audio.preload = "metadata";
            audio.src = url;
        });
        if (!Number.isFinite(durationInSeconds) || durationInSeconds <= 0) throw new Error("Audio duration could not be determined.");
        const src = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("Unable to read the recording."));
            reader.readAsDataURL(audioFile);
        });
        return { src, name: file.name, durationInSeconds };
    } finally {
        audio.onloadedmetadata = null;
        audio.onerror = null;
        audio.removeAttribute("src");
        audio.load();
        URL.revokeObjectURL(url);
    }
}
