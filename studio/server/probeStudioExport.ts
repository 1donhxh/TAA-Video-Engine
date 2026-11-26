import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { ExportVerification } from "../src/types/exportJob";

const run = promisify(execFile);

type ExpectedMedia = {
    width: number;
    height: number;
    fps: number;
    frames: number;
    audioRequired: boolean;
};

type Stream = {
    codec_type?: string;
    codec_name?: string;
    width?: number;
    height?: number;
    avg_frame_rate?: string;
    nb_frames?: string;
    nb_read_packets?: string;
    duration?: string;
    disposition?: { attached_pic?: number };
};

export class ExportVerificationError extends Error {
    readonly verification: Extract<ExportVerification, { passed: false }>;

    constructor(issues: string[], action: string) {
        super(issues.join(". ") + ". " + action);
        this.verification = { passed: false, issues, action };
    }
}

export async function probeStudioExport(executable: string, file: string, expected: ExpectedMedia,
    signal?: AbortSignal): Promise<Extract<ExportVerification, { passed: true }>> {
    let probe: { streams?: Stream[]; format?: { format_name?: string; size?: string } };
    try {
        const { stdout, stderr } = await run(executable, [
            "-v", "error", "-count_packets", "-show_entries",
            "format=format_name,size:stream=codec_type,codec_name,width,height,avg_frame_rate,nb_frames,nb_read_packets,duration:stream_disposition=attached_pic",
            "-of", "json", file,
        ], { timeout: 30_000, maxBuffer: 64 * 1024, windowsHide: true, signal });
        if (stderr.trim()) throw new Error(stderr.trim());
        probe = JSON.parse(stdout);
    } catch (error) {
        if (!signal?.aborted) console.error("[Studio export] Output probe failed", error);
        throw new ExportVerificationError(["FFprobe could not verify the exported MP4"],
            "Check the Studio terminal for details, then retry.");
    }

    const video = probe.streams?.filter((stream) => stream.codec_type === "video" && !stream.disposition?.attached_pic) ?? [];
    const audio = probe.streams?.filter((stream) => stream.codec_type === "audio") ?? [];
    const track = video[0];
    const [numerator, denominator] = (track?.avg_frame_rate ?? "").split("/").map(Number);
    const fps = numerator / denominator;
    const duration = Number(track?.duration);
    const issues: string[] = [];
    if (!probe.format?.format_name?.split(",").includes("mp4") || !(Number(probe.format.size) > 0)) {
        issues.push("expected a nonempty MP4 container");
    }
    if (video.length !== 1 || track.codec_name !== "h264") issues.push("expected one H.264 video stream");
    if (track?.width !== expected.width || track?.height !== expected.height) {
        issues.push(`expected ${expected.width} × ${expected.height}, found ${track?.width ?? "unknown"} × ${track?.height ?? "unknown"}`);
    }
    if (!Number.isFinite(fps) || Math.abs(fps - expected.fps) > 0.01) issues.push(`expected ${expected.fps} FPS`);
    if (Number(track?.nb_frames) !== expected.frames) issues.push(`expected ${expected.frames} video frames, found ${track?.nb_frames ?? "unknown"}`);
    if (Number(track?.nb_read_packets) !== expected.frames) {
        issues.push(`expected ${expected.frames} readable video packets, found ${track?.nb_read_packets ?? "none"}`);
    }
    if (!Number.isFinite(duration) || Math.abs(duration - expected.frames / expected.fps) > 1 / expected.fps) {
        issues.push("video duration differs from the project timeline");
    }
    if (audio.length > 1 || (audio.length === 1 && (audio[0].codec_name !== "aac" ||
        !(Number(audio[0].nb_read_packets) > 0))) ||
        (expected.audioRequired && !audio.length)) {
        issues.push(expected.audioRequired ? "expected one AAC audio stream" : "expected at most one AAC audio stream");
    }
    if (issues.length) throw new ExportVerificationError(
        issues.map((issue) => issue[0].toUpperCase() + issue.slice(1)),
        "Check the project export settings and audio sources, then retry.");
    return {
        passed: true, width: expected.width, height: expected.height, fps, frames: Number(track.nb_frames),
        durationSeconds: duration, sizeBytes: Number(probe.format?.size), videoCodec: "h264",
        audioCodec: audio.length ? "aac" : null,
    };
}
