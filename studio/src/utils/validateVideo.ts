
import type {
    VideoMimeType,
} from "@engine/types/asset";

import {
    MEDIA_ASSET_LIMITS,
} from "../../../src/config/mediaAssets";

export function isVideoMimeType(
    value: string
): value is VideoMimeType {
    return (
        value === "video/mp4" ||
        value === "video/webm"
    );
}

export function validateVideoFileSize(
    size: number
): void {
    if (
        !Number.isSafeInteger(size) ||
        size <= 0
    ) {
        throw new Error(
            "The selected video file is empty or invalid."
        );
    }

    if (size > MEDIA_ASSET_LIMITS.video) {
        throw new Error(
            "Video exceeds the 20 MiB file size limit."
        );
    }
}

export function validateVideoSignature(
    bytes: Uint8Array,
    mimeType: string
): void {
    if (!isVideoMimeType(mimeType)) {
        throw new Error(
            "Only MP4 and WebM videos are supported."
        );
    }

    if (bytes.length < 12) {
        throw new Error(
            "Video file header is incomplete."
        );
    }

    const isMp4 =
        bytes[4] === 0x66 &&
        bytes[5] === 0x74 &&
        bytes[6] === 0x79 &&
        bytes[7] === 0x70;

    const isWebm =
        bytes[0] === 0x1a &&
        bytes[1] === 0x45 &&
        bytes[2] === 0xdf &&
        bytes[3] === 0xa3;

    const matches =
        (mimeType === "video/mp4" && isMp4) ||
        (mimeType === "video/webm" && isWebm);

    if (!matches) {
        throw new Error(
            "Video contents do not match the declared format."
        );
    }
}

export async function validateVideoFile(
    file: File
): Promise<void> {
    if (!isVideoMimeType(file.type)) {
        throw new Error(
            "Only MP4 and WebM videos are supported."
        );
    }

    validateVideoFileSize(file.size);

    const header = new Uint8Array(
        await file.slice(0, 32).arrayBuffer()
    );

    validateVideoSignature(
        header,
        file.type
    );
}
