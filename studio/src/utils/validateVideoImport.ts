
import type {
    VideoMimeType,
} from "@engine/types/asset";

import {
    MEDIA_ASSET_LIMITS,
    VIDEO_REQUEST_MS,
} from "../../../src/config/mediaAssets";

import {
    isVideoMimeType,
    validateVideoFile,
} from "./validateVideo";

import {
    readVideoFileMetadata,
} from "./readVideoMetadata";

const VALIDATION_ENDPOINT =
    "/__taa/media/validate-video";

const DURATION_TOLERANCE = 0.1;

export interface ValidatedVideoMetadata {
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

function validateServerMetadata(
    value: unknown,
    file: File
): ValidatedVideoMetadata {

    if (
        typeof value !== "object" ||
        value === null
    ) {
        throw new Error(
            "Video validator returned invalid metadata."
        );
    }

    const metadata =
        value as ValidatedVideoMetadata;

    const validCodec =
        file.type === "video/mp4"
            ? metadata.codec === "h264"
            : (
                metadata.codec === "vp8" ||
                metadata.codec === "vp9"
            );

    if (
        metadata.mimeType !== file.type ||
        metadata.sizeBytes !== file.size ||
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
        !Number.isFinite(
            metadata.durationInSeconds
        ) ||
        metadata.durationInSeconds <= 0 ||
        metadata.durationInSeconds >
            MEDIA_ASSET_LIMITS.maximumVideoDuration ||
        !Number.isFinite(metadata.fps) ||
        metadata.fps <= 0 ||
        metadata.fps > 60 ||
        typeof metadata.hasAudio !== "boolean" ||
        metadata.pixelFormat !== "yuv420p"
    ) {
        throw new Error(
            "Video validator returned inconsistent metadata."
        );
    }

    return metadata;
}

export async function requestVideoValidation(
    file: File
): Promise<ValidatedVideoMetadata> {

    await validateVideoFile(file);

    if (!isVideoMimeType(file.type)) {
        throw new Error(
            "Only MP4 and WebM videos are supported."
        );
    }

    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        VIDEO_REQUEST_MS
    );

    try {

        let response: Response;

        try {

            response = await fetch(
                VALIDATION_ENDPOINT,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": file.type,
                    },
                    body: file,
                    signal: controller.signal,
                    credentials: "same-origin",
                    cache: "no-store",
                    redirect: "error",
                }
            );

        } catch {

            if (controller.signal.aborted) {
                throw new Error(
                    "Video validation timed out."
                );
            }

            throw new Error(
                "Video validation server is unavailable. " +
                "Check that Studio is running."
            );
        }

        let report: {
            ok?: boolean;
            error?: string;
            metadata?: unknown;
        };

        try {

            const value: unknown =
                await response.json();

            if (
                typeof value !== "object" ||
                value === null ||
                Array.isArray(value)
            ) {
                throw new Error(
                    "Invalid validation response."
                );
            }

            report = value;

        } catch {

            if (controller.signal.aborted) {
                throw new Error(
                    "Video validation timed out."
                );
            }

            throw new Error(
                "Video validator returned an invalid response."
            );
        }

        if (
            !response.ok ||
            report.ok !== true
        ) {
            throw new Error(
                typeof report.error === "string"
                    ? report.error.slice(0, 500)
                    : "Video validation failed."
            );
        }

        return validateServerMetadata(
            report.metadata,
            file
        );

    } finally {

        clearTimeout(timeout);
    }
}

export async function validateVideoImport(
    file: File
): Promise<ValidatedVideoMetadata> {

    const serverMetadata =
        await requestVideoValidation(file);

    const browserMetadata =
        await readVideoFileMetadata(file);

    if (
        browserMetadata.width !==
            serverMetadata.width ||
        browserMetadata.height !==
            serverMetadata.height
    ) {
        throw new Error(
            "Browser and server video dimensions do not match."
        );
    }

    if (
        Math.abs(
            browserMetadata.durationInSeconds -
            serverMetadata.durationInSeconds
        ) > DURATION_TOLERANCE
    ) {
        throw new Error(
            "Browser and server video durations do not match."
        );
    }

    return serverMetadata;
}
