
import { spawn } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import type {
    VideoMimeType,
} from "../../src/types/asset";

import {
    MEDIA_ASSET_LIMITS,
    VIDEO_BRIDGE_MS,
} from "../../src/config/mediaAssets";

const root = fileURLToPath(
    new URL("../../", import.meta.url)
);

const MAXIMUM_OUTPUT_BYTES = 64 * 1024;

let validationActive = false;

export interface StudioVideoMetadata {
    mimeType: VideoMimeType;
    codec: "h264" | "vp8" | "vp9";
    width: number;
    height: number;
    durationInSeconds: number;
    fps: number;
    sizeBytes: number;
    hasAudio: boolean;
    pixelFormat: "yuv420p";
}

export class StudioVideoValidationError extends Error {
    constructor(
        message: string,
        public readonly status: number
    ) {
        super(message);
        this.name = "StudioVideoValidationError";
    }
}

function validateMetadata(
    value: unknown,
    mimeType: VideoMimeType,
    sizeBytes: number
): StudioVideoMetadata {

    if (
        typeof value !== "object" ||
        value === null
    ) {
        throw new StudioVideoValidationError(
            "Invalid video validation response.",
            503
        );
    }

    const metadata = value as StudioVideoMetadata;

    const validCodec =
        mimeType === "video/mp4"
            ? metadata.codec === "h264"
            : (
                metadata.codec === "vp8" ||
                metadata.codec === "vp9"
            );

    if (
        metadata.mimeType !== mimeType ||
        metadata.sizeBytes !== sizeBytes ||
        !validCodec ||
        !Number.isSafeInteger(metadata.width) ||
        !Number.isSafeInteger(metadata.height) ||
        metadata.width <= 0 ||
        metadata.height <= 0 ||
        metadata.width >
            MEDIA_ASSET_LIMITS.maximumDimension ||
        metadata.height >
            MEDIA_ASSET_LIMITS.maximumDimension ||
        metadata.width * metadata.height >
            MEDIA_ASSET_LIMITS.maximumPixels ||
        !Number.isFinite(metadata.durationInSeconds) ||
        metadata.durationInSeconds <= 0 ||
        metadata.durationInSeconds >
            MEDIA_ASSET_LIMITS.maximumVideoDuration ||
        !Number.isFinite(metadata.fps) ||
        metadata.fps <= 0 ||
        metadata.fps > 60 ||
        typeof metadata.hasAudio !== "boolean" ||
        metadata.pixelFormat !== "yuv420p"
    ) {
        throw new StudioVideoValidationError(
            "Invalid video metadata returned by validator.",
            503
        );
    }

    return metadata;
}

function runValidationBridge(
    media: Buffer,
    mimeType: VideoMimeType,
    signal?: AbortSignal
): Promise<StudioVideoMetadata> {

    return new Promise((resolve, reject) => {

        const child = spawn(
            "python",
            [
                join(
                    root,
                    "scripts",
                    "studio_video_validation.py"
                ),
                mimeType,
            ],
            {
                cwd: root,
                windowsHide: true,
                detached: process.platform !== "win32",
                stdio: ["pipe", "pipe", "pipe"],
                env: {
                    ...process.env,
                    PYTHONDONTWRITEBYTECODE: "1",
                },
            }
        );

        const chunks: Buffer[] = [];

        let outputBytes = 0;
        let diagnostics = "";
        let failure: Error | undefined;

        function stop(error: Error): void {

            if (!failure) {
                failure = error;
            }

            child.stdin.destroy();
            if (process.platform === "win32") {
                child.kill();
            } else if (child.pid !== undefined) {
                try {
                    process.kill(-child.pid, "SIGKILL");
                } catch (cause) {
                    if ((cause as NodeJS.ErrnoException).code !== "ESRCH") child.kill();
                }
            }
        }

        const timeout = setTimeout(() => {
            stop(
                new StudioVideoValidationError(
                    "Video validation timed out.",
                    504
                )
            );
        }, VIDEO_BRIDGE_MS);

        const onAbort = () => stop(new StudioVideoValidationError("Video validation was cancelled.", 400));
        signal?.addEventListener("abort", onAbort, { once: true });

        child.stdout.on(
            "data",
            (chunk: Buffer) => {

                if (failure) return;

                outputBytes += chunk.length;

                if (
                    outputBytes >
                    MAXIMUM_OUTPUT_BYTES
                ) {
                    stop(
                        new StudioVideoValidationError(
                            "Video validation output exceeded its limit.",
                            503
                        )
                    );
                    return;
                }

                chunks.push(chunk);
            }
        );

        child.stderr.setEncoding("utf8");

        let diagnosticBytes = 0;
        child.stderr.on(
            "data",
            (chunk: string) => {
                if (failure) return;
                diagnosticBytes += Buffer.byteLength(chunk);
                if (diagnosticBytes > MAXIMUM_OUTPUT_BYTES) {
                    stop(new StudioVideoValidationError("Video validation diagnostics exceeded their limit.", 503));
                    return;
                }
                diagnostics = (
                    diagnostics + chunk
                ).slice(-4096);
            }
        );

        child.stdin.on("error", () => {
            // A rejected request may close stdin early.
            // The process exit result remains authoritative.
        });

        child.once("error", (error) => {

            failure = new StudioVideoValidationError(
                "Python video validation is unavailable.",
                503
            );

            console.error(
                "[Studio video validation]",
                error
            );
        });

        child.once("close", (code) => {

            clearTimeout(timeout);
            signal?.removeEventListener("abort", onAbort);

            if (failure) {
                reject(failure);
                return;
            }

            if (diagnostics.trim()) {
                console.error(
                    "[Studio video validation]",
                    diagnostics
                );
            }

            try {

                const report = JSON.parse(
                    Buffer.concat(chunks).toString("utf8")
                );

                if (
                    code === 1 &&
                    report?.ok === false &&
                    typeof report.error === "string"
                ) {
                    throw new StudioVideoValidationError(
                        report.error.slice(0, 500),
                        400
                    );
                }

                if (
                    code !== 0 ||
                    report?.ok !== true
                ) {
                    throw new StudioVideoValidationError(
                        "Video validation is unavailable.",
                        503
                    );
                }

                resolve(
                    validateMetadata(
                        report.metadata,
                        mimeType,
                        media.length
                    )
                );

            } catch (error) {

                reject(
                    error instanceof StudioVideoValidationError
                        ? error
                        : new StudioVideoValidationError(
                            "Invalid video validation response.",
                            503
                        )
                );
            }
        });

        child.stdin.end(media);
    });
}

export async function validateStudioVideo(
    media: Buffer,
    mimeType: string,
    signal?: AbortSignal
): Promise<StudioVideoMetadata> {

    if (
        mimeType !== "video/mp4" &&
        mimeType !== "video/webm"
    ) {
        throw new StudioVideoValidationError(
            "Only MP4 and WebM are supported.",
            415
        );
    }

    if (!Buffer.isBuffer(media) || media.length === 0) {
        throw new StudioVideoValidationError(
            "Video file is empty or invalid.",
            400
        );
    }

    if (media.length > MEDIA_ASSET_LIMITS.video) {
        throw new StudioVideoValidationError(
            "Video exceeds the 20 MiB file size limit.",
            413
        );
    }

    if (validationActive) {
        throw new StudioVideoValidationError(
            "Another video is being validated. Please wait.",
            409
        );
    }

    validationActive = true;

    try {
        if (signal?.aborted) throw new StudioVideoValidationError("Video validation was cancelled.", 400);
        return await runValidationBridge(
            media,
            mimeType,
            signal
        );
    } finally {
        validationActive = false;
    }
}
