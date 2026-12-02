
import type {
    DynamicVideoConfig,
} from "@engine/types/scene";

import {
    readImageDimensions,
} from "./readMediaAsset";

import {
    validateEmbeddedSvg,
} from "./validateSvg";
import { validateVideoImport } from "./validateVideoImport";
import { validateAssetMetadata } from "./mediaAssets";

/**
 * Validate actual visual media contents before
 * accepting a project into the workspace.
 *
 * Assets are validated sequentially to limit
 * memory pressure. Shared assets are validated
 * once rather than once per referencing element.
 */
export async function validateImportedMedia(
    config: DynamicVideoConfig
): Promise<void> {
    for (const asset of config.assets ?? []) {
        try {
            if (asset.type === "video") {
                validateAssetMetadata(asset);
                const blob = await (await fetch(asset.src)).blob();
                const metadata = await validateVideoImport(new File([blob], asset.name, { type: asset.mimeType }));
                if (metadata.width !== asset.width || metadata.height !== asset.height ||
                    Math.abs(metadata.durationInSeconds - asset.durationInSeconds) > 0.001) {
                    throw new Error("Declared video properties differ from decoded media.");
                }
                continue;
            }
            if (asset.type === "svg") {
                validateEmbeddedSvg(
                    asset.src,
                    asset.sizeBytes,
                    asset.width,
                    asset.height
                );

                // Confirm that the browser can decode
                // the validated SVG as an image.
                //
                // Browser intrinsic dimensions can differ
                // from viewBox-derived SVG dimensions.
                await readImageDimensions(asset.src);

                continue;
            }

            if (asset.type !== "image") {
                throw new Error(
                    "Unsupported imported media type."
                );
            }

            const { width, height } =
                await readImageDimensions(asset.src);

            if (
                width !== asset.width ||
                height !== asset.height
            ) {
                throw new Error(
                    `Declared dimensions ${asset.width} × ${asset.height} ` +
                    `do not match actual dimensions ${width} × ${height}.`
                );
            }
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : "Image validation failed.";

            throw new Error(
                `Invalid media asset "${asset.name}": ${message}`
            );
        }
    }
}
