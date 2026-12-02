
import type {
    MediaAsset,
    RasterMediaAsset,
    SvgMediaAsset,
} from "../types/asset";

import type {
    ImageElement,
} from "../types/scene";

export type VisualMediaAsset =
    RasterMediaAsset | SvgMediaAsset;

export type MediaAssetIndex = ReadonlyMap<
    string,
    MediaAsset
>;

export function createMediaAssetIndex(
    assets: readonly MediaAsset[] = []
): MediaAssetIndex {
    const index = new Map<string, MediaAsset>();

    for (const asset of assets) {
        if (index.has(asset.id)) {
            throw new Error(
                `Duplicate media asset ID: ${asset.id}`
            );
        }

        index.set(asset.id, asset);
    }

    return index;
}

export function resolveRasterAsset(
    assetId: string,
    assets?: MediaAssetIndex
): RasterMediaAsset {
    const asset = assets?.get(assetId);

    if (!asset) {
        throw new Error(
            `Referenced media asset not found: ${assetId}`
        );
    }

    if (asset.type !== "image") {
        throw new Error(
            `Asset ${assetId} is not a raster image.`
        );
    }

    return asset;
}

export function resolveVisualAsset(
    assetId: string,
    assets?: MediaAssetIndex
): VisualMediaAsset {
    const asset = assets?.get(assetId);

    if (!asset) {
        throw new Error(
            `Referenced media asset not found: ${assetId}`
        );
    }

    if (
        asset.type !== "image" &&
        asset.type !== "svg"
    ) {
        throw new Error(
            `Asset ${assetId} is not a supported visual asset.`
        );
    }

    return asset;
}

export function resolveImageSource(
    element: ImageElement,
    assets?: MediaAssetIndex
): string {
    const elementId = element.id;
    const assetId = element.assetId;
    const source = element.src;

    if (assetId !== undefined) {
        if (source !== undefined) {
            throw new Error(
                `Image ${elementId} contains conflicting sources.`
            );
        }

        if (
            typeof assetId !== "string" ||
            !assetId.trim()
        ) {
            throw new Error(
                `Image ${elementId} has an invalid asset reference.`
            );
        }

        return resolveVisualAsset(
            assetId,
            assets
        ).src;
    }

    if (
        typeof source !== "string" ||
        !source.trim()
    ) {
        throw new Error(
            `Image ${elementId} has no valid source.`
        );
    }

    return source;
}
