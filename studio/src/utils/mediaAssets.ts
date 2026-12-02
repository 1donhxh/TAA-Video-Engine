
import type { MediaAsset } from "@engine/types/asset";
import type { DynamicVideoConfig } from "@engine/types/scene";

import {
    MEDIA_ASSET_LIMITS,
    getMediaAssetKind,
    getMediaAssetSizeLimit,
} from "../../../src/config/mediaAssets";

export function getProjectAssets(
    config: DynamicVideoConfig
): readonly MediaAsset[] {
    return config.assets ?? [];
}

export function getProjectAsset(
    config: DynamicVideoConfig,
    assetId: string
): MediaAsset | undefined {
    return getProjectAssets(config).find(
        (asset) => asset.id === assetId
    );
}

export function getProjectAssetBytes(
    config: DynamicVideoConfig
): number {
    return getProjectAssets(config).reduce(
        (total, asset) => total + asset.sizeBytes,
        0
    );
}

export function getRemainingAssetBytes(
    config: DynamicVideoConfig
): number {
    return Math.max(
        0,
        MEDIA_ASSET_LIMITS.project -
            getProjectAssetBytes(config)
    );
}

export function formatAssetSize(
    bytes: number
): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KiB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

export function normalizeAssetName(
    name: string
): string {
    const normalized = name.trim();

    if (!normalized) {
        throw new Error("Asset name cannot be empty.");
    }

    if (
        normalized.length >
        MEDIA_ASSET_LIMITS.maximumNameLength
    ) {
        throw new Error("Asset name is too long.");
    }

    return normalized;
}

export function validateAssetMetadata(
    asset: MediaAsset
): void {
    if (
        typeof asset.id !== "string" ||
        !asset.id.trim()
    ) {
        throw new Error("Asset ID is missing.");
    }

    normalizeAssetName(asset.name);

    if (
        getMediaAssetKind(asset.mimeType) !== asset.type
    ) {
        throw new Error("Unsupported asset format.");
    }

    if (
        !Number.isSafeInteger(asset.sizeBytes) ||
        asset.sizeBytes <= 0 ||
        asset.sizeBytes >
            getMediaAssetSizeLimit(asset.type)
    ) {
        throw new Error("Invalid asset file size.");
    }

    if (
        !Number.isSafeInteger(asset.width) ||
        !Number.isSafeInteger(asset.height) ||
        asset.width <= 0 ||
        asset.height <= 0 ||
        asset.width >
            MEDIA_ASSET_LIMITS.maximumDimension ||
        asset.height >
            MEDIA_ASSET_LIMITS.maximumDimension ||
        asset.width * asset.height >
            MEDIA_ASSET_LIMITS.maximumPixels
    ) {
        throw new Error("Invalid asset dimensions.");
    }

    if (
        typeof asset.createdAt !== "string" ||
        !Number.isFinite(Date.parse(asset.createdAt))
    ) {
        throw new Error("Invalid asset creation date.");
    }

    if (asset.type === "video") {
        if (
            !Number.isFinite(asset.durationInSeconds) ||
            asset.durationInSeconds <= 0 ||
            asset.durationInSeconds >
                MEDIA_ASSET_LIMITS.maximumVideoDuration
        ) {
            throw new Error("Invalid video duration.");
        }
    }

    const prefix = `data:${asset.mimeType};base64,`;

    if (
        typeof asset.src !== "string" ||
        !asset.src.startsWith(prefix)
    ) {
        throw new Error("Invalid embedded asset source.");
    }

    const payload = asset.src.slice(prefix.length);

    const expectedLength =
        4 * Math.ceil(asset.sizeBytes / 3);

    if (
        payload.length !== expectedLength ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)
    ) {
        throw new Error("Invalid asset encoding.");
    }

    const padding = payload.endsWith("==")
        ? 2
        : payload.endsWith("=")
            ? 1
            : 0;

    const decodedBytes =
        (payload.length / 4) * 3 - padding;

    if (decodedBytes !== asset.sizeBytes) {
        throw new Error("Asset size does not match its source.");
    }
}

export function registerProjectAsset(
    config: DynamicVideoConfig,
    asset: MediaAsset
): DynamicVideoConfig {
    validateAssetMetadata(asset);

    const assets = getProjectAssets(config);

    if (getProjectAsset(config, asset.id)) {
        throw new Error("An asset with this ID already exists.");
    }
    if (asset.type === "video" && assets.some((item) => item.type === "video" &&
        item.sizeBytes === asset.sizeBytes && item.src === asset.src)) {
        throw new Error("This video is already in the project media library.");
    }

    if (
        assets.length >= MEDIA_ASSET_LIMITS.maximumAssets
    ) {
        throw new Error("Project asset limit reached.");
    }

    if (
        asset.sizeBytes > getRemainingAssetBytes(config)
    ) {
        throw new Error("Project media storage limit exceeded.");
    }

    return {
        ...config,
        assets: [
            ...assets,
            {
                ...asset,
                name: normalizeAssetName(asset.name),
            },
        ],
    };
}

export function renameProjectAsset(
    config: DynamicVideoConfig,
    assetId: string,
    name: string
): DynamicVideoConfig {
    const normalized = normalizeAssetName(name);

    if (!getProjectAsset(config, assetId)) {
        throw new Error("Asset not found.");
    }

    return {
        ...config,
        assets: getProjectAssets(config).map(
            (asset) =>
                asset.id === assetId
                    ? { ...asset, name: normalized }
                    : asset
        ),
    };
}

export function getAssetUsageCount(
    config: DynamicVideoConfig,
    assetId: string
): number {
    let count = 0;

    for (const scene of config.scenes) {
        for (const element of scene.elements) {
            if (
                "assetId" in element &&
                element.assetId === assetId
            ) {
                count++;
            }
        }
    }

    return count;
}

export function removeProjectAsset(
    config: DynamicVideoConfig,
    assetId: string
): DynamicVideoConfig {
    if (!getProjectAsset(config, assetId)) {
        throw new Error("Asset not found.");
    }

    const usage = getAssetUsageCount(
        config,
        assetId
    );

    if (usage > 0) {
        throw new Error(
            `Cannot delete asset: used by ${usage} element(s).`
        );
    }

    return {
        ...config,
        assets: getProjectAssets(config).filter(
            (asset) => asset.id !== assetId
        ),
    };
}
