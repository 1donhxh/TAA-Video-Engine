
import type { SvgMediaAsset } from "@engine/types/asset";

import {
    MEDIA_ASSET_LIMITS,
} from "../../../src/config/mediaAssets";

import {
    normalizeAssetName,
    validateAssetMetadata,
} from "./mediaAssets";

import { validateSvg } from "./validateSvg";

export async function readSvgAsset(
    file: File
): Promise<SvgMediaAsset> {
    if (file.type !== "image/svg+xml") {
        throw new Error("Only SVG graphics are supported.");
    }

    if (file.size <= 0) {
        throw new Error("The selected SVG file is empty.");
    }

    if (file.size > MEDIA_ASSET_LIMITS.svg) {
        throw new Error("SVG exceeds the 1 MiB file size limit.");
    }

    const name = normalizeAssetName(file.name);

    const bytes = new Uint8Array(
        await file.arrayBuffer()
    );

    let source: string;

    try {
        source = new TextDecoder("utf-8", {
            fatal: true,
        }).decode(bytes);
    } catch {
        throw new Error("SVG must contain valid UTF-8 text.");
    }

    const { width, height } = validateSvg(source);

    const encoded = new TextEncoder().encode(source);

    let binary = "";

    for (
        let offset = 0;
        offset < encoded.length;
        offset += 8192
    ) {
        binary += String.fromCharCode(
            ...encoded.subarray(offset, offset + 8192)
        );
    }

    const asset: SvgMediaAsset = {
        id: crypto.randomUUID(),
        name,
        type: "svg",
        mimeType: "image/svg+xml",
        src: `data:image/svg+xml;base64,${btoa(binary)}`,
        sizeBytes: encoded.length,
        width,
        height,
        createdAt: new Date().toISOString(),
    };

    validateAssetMetadata(asset);

    return asset;
}
