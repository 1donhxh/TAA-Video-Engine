
import {
    MEDIA_ASSET_LIMITS,
} from "../../../src/config/mediaAssets";

export interface VideoMetadata {
    width: number;
    height: number;
    durationInSeconds: number;
}

const VIDEO_METADATA_TIMEOUT = 15000;

/**
 * Extract and validate metadata using the browser's
 * native video decoder.
 *
 * This utility does not play the video or retain
 * a reference to the media after completion.
 */
export function readVideoMetadata(
    source: string
): Promise<VideoMetadata> {
    return new Promise((resolve, reject) => {
        if (
            typeof source !== "string" ||
            !source.trim()
        ) {
            reject(new Error("Video source is missing."));
            return;
        }

        const video = document.createElement("video");

        video.preload = "metadata";
        video.muted = true;
        video.playsInline = true;

        let settled = false;
        let timeout: number | undefined;

        function cleanup(): void {
            if (timeout !== undefined) {
                window.clearTimeout(timeout);
            }

            video.removeEventListener(
                "loadedmetadata",
                onMetadata
            );

            video.removeEventListener(
                "error",
                onError
            );

            video.pause();
            video.removeAttribute("src");
            video.load();
        }

        function fail(message: string): void {
            if (settled) return;

            settled = true;
            cleanup();

            reject(new Error(message));
        }

        function onError(): void {
            fail(
                "Video metadata could not be decoded. " +
                "The file may be damaged or unsupported."
            );
        }

        function onMetadata(): void {
            if (settled) return;

            const width = video.videoWidth;
            const height = video.videoHeight;
            const durationInSeconds = video.duration;

            if (
                !Number.isSafeInteger(width) ||
                !Number.isSafeInteger(height) ||
                width <= 0 ||
                height <= 0
            ) {
                fail("Video has invalid dimensions.");
                return;
            }

            if (
                width >
                    MEDIA_ASSET_LIMITS.maximumDimension ||
                height >
                    MEDIA_ASSET_LIMITS.maximumDimension ||
                width * height >
                    MEDIA_ASSET_LIMITS.maximumPixels
            ) {
                fail(
                    "Video dimensions exceed supported limits."
                );
                return;
            }

            if (
                !Number.isFinite(durationInSeconds) ||
                durationInSeconds <= 0
            ) {
                fail("Video has an invalid duration.");
                return;
            }

            if (
                durationInSeconds >
                MEDIA_ASSET_LIMITS.maximumVideoDuration
            ) {
                fail(
                    "Video exceeds the 60-second duration limit."
                );
                return;
            }

            settled = true;

            const metadata: VideoMetadata = {
                width,
                height,
                durationInSeconds,
            };

            cleanup();
            resolve(metadata);
        }

        video.addEventListener(
            "loadedmetadata",
            onMetadata
        );

        video.addEventListener(
            "error",
            onError
        );

        timeout = window.setTimeout(() => {
            fail("Video metadata extraction timed out.");
        }, VIDEO_METADATA_TIMEOUT);

        try {
            video.src = source;
            video.load();
        } catch {
            fail("Could not load the video source.");
        }
    });
}

/**
 * Extract metadata from a local file without first
 * converting the entire file into a base64 string.
 */
export async function readVideoFileMetadata(
    file: File
): Promise<VideoMetadata> {
    const url = URL.createObjectURL(file);

    try {
        return await readVideoMetadata(url);
    } finally {
        URL.revokeObjectURL(url);
    }
}
