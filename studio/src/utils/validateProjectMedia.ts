
import type {
    RasterMediaAsset,
    SvgMediaAsset,
    VideoMediaAsset,
} from "@engine/types/asset";

import {
    MEDIA_ASSET_LIMITS,
} from "../../../src/config/mediaAssets";

import {
    validateAssetMetadata,
} from "./mediaAssets";

import {
    validateEmbeddedSvg,
} from "./validateSvg";

type VisualMediaAsset =
    | RasterMediaAsset
    | SvgMediaAsset
    | VideoMediaAsset;

type AssetIndex = ReadonlyMap<
    string,
    VisualMediaAsset
>;

function isRecord(
    value: unknown
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

function validateRasterEncoding(
    asset: RasterMediaAsset
): void {
    const payload = asset.src.slice(
        asset.src.indexOf(",") + 1
    );

    let decoded: string;

    try {
        decoded = atob(payload);
    } catch {
        throw new Error(
            `Invalid image encoding: ${asset.name}.`
        );
    }

    if (
        decoded.length !== asset.sizeBytes ||
        btoa(decoded) !== payload
    ) {
        throw new Error(
            `Invalid image length or padding: ${asset.name}.`
        );
    }

    const byte = (index: number) =>
        decoded.charCodeAt(index);

    const png =
        decoded.length >= 8 &&
        [137, 80, 78, 71, 13, 10, 26, 10].every(
            (value, index) => byte(index) === value
        );

    const jpeg =
        decoded.length >= 3 &&
        byte(0) === 255 &&
        byte(1) === 216 &&
        byte(2) === 255;

    const webp =
        decoded.length >= 12 &&
        decoded.slice(0, 4) === "RIFF" &&
        decoded.slice(8, 12) === "WEBP";

    const matches =
        (asset.mimeType === "image/png" && png) ||
        (asset.mimeType === "image/jpeg" && jpeg) ||
        (asset.mimeType === "image/webp" && webp);

    if (!matches) {
        throw new Error(
            `Image contents do not match the declared format: ${asset.name}.`
        );
    }
}

export function validateProjectMedia(
    value: unknown
): AssetIndex {
    const index = new Map<
        string,
        VisualMediaAsset
    >();

    // Older projects do not contain a Media library.
    if (value === undefined) {
        return index;
    }

    if (!Array.isArray(value)) {
        throw new Error(
            "Project media must be an array."
        );
    }

    if (
        value.length >
        MEDIA_ASSET_LIMITS.maximumAssets
    ) {
        throw new Error(
            "Project media asset limit exceeded."
        );
    }

    let totalBytes = 0;

    for (const item of value) {
        if (!isRecord(item)) {
            throw new Error(
                "Invalid project media asset."
            );
        }

        if (
            typeof item.id !== "string" ||
            !item.id.trim() ||
            item.id !== item.id.trim()
        ) {
            throw new Error(
                "Invalid media asset ID."
            );
        }

        if (index.has(item.id)) {
            throw new Error(
                `Duplicate media asset ID: ${item.id}.`
            );
        }

        if (
            typeof item.name !== "string" ||
            !item.name.trim()
        ) {
            throw new Error(
                "Invalid media asset name."
            );
        }

        if (
            item.type !== "image" &&
            item.type !== "svg" && item.type !== "video"
        ) {
            throw new Error(
                `Unsupported project media type: ${String(item.type)}.`
            );
        }

        if (
            typeof item.src !== "string" ||
            typeof item.sizeBytes !== "number" ||
            typeof item.width !== "number" ||
            typeof item.height !== "number" ||
            typeof item.createdAt !== "string"
        ) {
            throw new Error(
                `Invalid media metadata: ${item.name}.`
            );
        }

        const metadata = {
            id: item.id,
            name: item.name,
            src: item.src,
            sizeBytes: item.sizeBytes,
            width: item.width,
            height: item.height,
            createdAt: item.createdAt,
        };

        let asset: VisualMediaAsset;

        if (item.type === "video") {
            if ((item.mimeType !== "video/mp4" && item.mimeType !== "video/webm") ||
                typeof item.durationInSeconds !== "number") throw new Error("Invalid video metadata.");
            asset = { ...metadata, type: "video", mimeType: item.mimeType, durationInSeconds: item.durationInSeconds };
        } else if (item.type === "svg") {
            if (item.mimeType !== "image/svg+xml") {
                throw new Error(
                    `Unsupported SVG format: ${item.name}.`
                );
            }

            asset = {
                ...metadata,
                type: "svg",
                mimeType: "image/svg+xml",
            };
        } else {
            if (
                item.mimeType !== "image/png" &&
                item.mimeType !== "image/jpeg" &&
                item.mimeType !== "image/webp"
            ) {
                throw new Error(
                    `Unsupported image format: ${item.name}.`
                );
            }

            asset = {
                ...metadata,
                type: "image",
                mimeType: item.mimeType,
            };
        }

        validateAssetMetadata(asset);

        totalBytes += asset.sizeBytes;

        if (
            totalBytes >
            MEDIA_ASSET_LIMITS.project
        ) {
            throw new Error(
                "Project media storage limit exceeded."
            );
        }

        if (asset.type === "svg") {
            validateEmbeddedSvg(
                asset.src,
                asset.sizeBytes,
                asset.width,
                asset.height
            );
        } else if (asset.type === "image") {
            validateRasterEncoding(asset);
        }

        index.set(asset.id, asset);
    }

    return index;
}

export function validateImageReference(
    element: Record<string, unknown>,
    assets: AssetIndex
): void {
    const label = `Image ${String(element.id)}`;

    const hasSource = "src" in element;
    const hasAsset = "assetId" in element;

    if (hasSource && hasAsset) {
        throw new Error(
            `${label} contains conflicting image sources.`
        );
    }

    if (!hasSource && !hasAsset) {
        throw new Error(
            `${label}: Image source is missing.`
        );
    }

    if (hasAsset) {
        if (
            typeof element.assetId !== "string" ||
            !element.assetId.trim()
        ) {
            throw new Error(
                `${label}: Invalid media asset reference.`
            );
        }

        if (!assets.has(element.assetId)) {
            throw new Error(
                `${label}: Referenced media asset not found: ${element.assetId}.`
            );
        }
        if (assets.get(element.assetId)?.type === "video") {
            throw new Error(`${label}: A video asset cannot supply an image.`);
        }

        return;
    }

    if (
        typeof element.src !== "string" ||
        !element.src.trim()
    ) {
        throw new Error(
            `${label}: Image source is missing.`
        );
    }
}
