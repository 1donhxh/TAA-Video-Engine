
import type {
    RasterMediaAsset,
    RasterMimeType,
    VideoMediaAsset,
} from "@engine/types/asset";

import {
    MEDIA_ASSET_LIMITS,
    getMediaAssetKind,
} from "../../../src/config/mediaAssets";

import {
    normalizeAssetName,
    validateAssetMetadata,
} from "./mediaAssets";
import { validateVideoImport } from "./validateVideoImport";

export async function readVideoAsset(file: File): Promise<VideoMediaAsset> {
    const name = normalizeAssetName(file.name);
    const metadata = await validateVideoImport(file);
    const asset: VideoMediaAsset = {
        id: crypto.randomUUID(), name, type: "video", mimeType: metadata.mimeType,
        width: metadata.width, height: metadata.height, durationInSeconds: metadata.durationInSeconds,
        sizeBytes: file.size, src: await readDataUrl(file), createdAt: new Date().toISOString(),
    };
    validateAssetMetadata(asset);
    return asset;
}

function readDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result !== "string") {
                reject(new Error("Invalid media file."));
                return;
            }

            resolve(reader.result);
        };

        reader.onerror = () => {
            reject(new Error("Could not read media file."));
        };

        reader.onabort = () => {
            reject(new Error("Media import was cancelled."));
        };

        reader.readAsDataURL(file);
    });
}

async function validateRasterSignature(
    file: File
): Promise<void> {
    const bytes = new Uint8Array(
        await file.slice(0, 12).arrayBuffer()
    );

    const isPng =
        bytes.length >= 8 &&
        [137, 80, 78, 71, 13, 10, 26, 10].every(
            (value, index) => bytes[index] === value
        );

    const isJpeg =
        bytes.length >= 3 &&
        bytes[0] === 255 &&
        bytes[1] === 216 &&
        bytes[2] === 255;

    const isWebp =
        bytes.length >= 12 &&
        String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
        String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

    const matches =
        (file.type === "image/png" && isPng) ||
        (file.type === "image/jpeg" && isJpeg) ||
        (file.type === "image/webp" && isWebp);

    if (!matches) {
        throw new Error(
            "File contents do not match the declared image format."
        );
    }
}

export function readImageDimensions(
    src: string
): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
        const image = new Image();

        const timeout = window.setTimeout(() => {
            cleanup();
            image.src = "";
            reject(new Error("Image decoding timed out."));
        }, 15000);

        function cleanup() {
            window.clearTimeout(timeout);
            image.onload = null;
            image.onerror = null;
        }

        image.onload = () => {
            const width = image.naturalWidth;
            const height = image.naturalHeight;

            cleanup();

            if (
                width <= 0 ||
                height <= 0 ||
                width > MEDIA_ASSET_LIMITS.maximumDimension ||
                height > MEDIA_ASSET_LIMITS.maximumDimension ||
                width * height > MEDIA_ASSET_LIMITS.maximumPixels
            ) {
                reject(
                    new Error("Image dimensions exceed supported limits.")
                );
                return;
            }

            resolve({ width, height });
        };

        image.onerror = () => {
            cleanup();
            reject(new Error("Image could not be decoded."));
        };

        image.src = src;
    });
}

export async function readMediaAsset(
    file: File
): Promise<RasterMediaAsset> {
    if (getMediaAssetKind(file.type) !== "image") {
        throw new Error(
            "Only PNG, JPEG and WebP images are currently supported."
        );
    }

    if (file.size <= 0) {
        throw new Error("The selected file is empty.");
    }

    if (file.size > MEDIA_ASSET_LIMITS.image) {
        throw new Error(
            "Image exceeds the 5 MiB file size limit."
        );
    }

    const name = normalizeAssetName(file.name);

    await validateRasterSignature(file);

    const src = await readDataUrl(file);

    const { width, height } =
        await readImageDimensions(src);

    const asset: RasterMediaAsset = {
        id: crypto.randomUUID(),
        name,
        type: "image",
        mimeType: file.type as RasterMimeType,
        src,
        sizeBytes: file.size,
        width,
        height,
        createdAt: new Date().toISOString(),
    };

    validateAssetMetadata(asset);

    return asset;
}
