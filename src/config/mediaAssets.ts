
import type {
    MediaAssetKind,
    MediaMimeType,
} from "../types/asset";

const MIB = 1024 * 1024;

// Python allows 15 s to probe and 60 s to decode. Leave time for startup,
// bounded pipe drainage and worker shutdown before the browser gives up.
export const VIDEO_UPLOAD_MS = 15_000;
export const VIDEO_BRIDGE_MS = 105_000;
export const VIDEO_REQUEST_MS = VIDEO_UPLOAD_MS + VIDEO_BRIDGE_MS + 10_000;

export const MEDIA_ASSET_LIMITS = {
    image: 5 * MIB,
    svg: 1 * MIB,
    video: 20 * MIB,
    project: 30 * MIB,
    maximumAssets: 100,
    maximumDimension: 4096,
    maximumPixels: 16_777_216,
    maximumVideoDuration: 60,
    maximumNameLength: 120,
} as const;

export const MEDIA_MIME_TYPES: Readonly<
    Record<MediaAssetKind, readonly MediaMimeType[]>
> = {
    image: [
        "image/png",
        "image/jpeg",
        "image/webp",
    ],
    svg: [
        "image/svg+xml",
    ],
    video: [
        "video/mp4",
        "video/webm",
    ],
};

export function getMediaAssetKind(
    mimeType: string
): MediaAssetKind | undefined {
    const kinds: MediaAssetKind[] = [
        "image",
        "svg",
        "video",
    ];

    return kinds.find((kind) =>
        MEDIA_MIME_TYPES[kind].some(
            (mime) => mime === mimeType
        )
    );
}

export function getMediaAssetSizeLimit(
    kind: MediaAssetKind
): number {
    return MEDIA_ASSET_LIMITS[kind];
}
