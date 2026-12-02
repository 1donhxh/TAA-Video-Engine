
import { readMediaAsset } from "./readMediaAsset";

/**
 * Embed a validated raster image directly in an element.
 *
 * Uses the same file validation and decoding safeguards
 * as the reusable project Media library.
 */
export async function readElementImage(
    file: File
): Promise<string> {
    const asset = await readMediaAsset(file);

    return asset.src;
}
