
export const EXPORT_REQUEST_LIMIT_MIB = 64;

export const EXPORT_REQUEST_LIMIT_BYTES =
    EXPORT_REQUEST_LIMIT_MIB * 1024 * 1024;

/**
 * Serialize the project once and measure its actual
 * UTF-8 size before submitting it to the export server.
 */
export function serializeExportRequest(
    config: unknown
): string {
    const body = JSON.stringify(config);

    if (typeof body !== "string") {
        throw new Error("Invalid export configuration.");
    }

    const size = new TextEncoder().encode(body).byteLength;

    if (size > EXPORT_REQUEST_LIMIT_BYTES) {
        throw new Error(
            `This project is ${(size / 1024 / 1024).toFixed(2)} MiB ` +
            `and exceeds the ${EXPORT_REQUEST_LIMIT_MIB} MiB export limit. ` +
            "Remove unused media, compress large images or audio, " +
            "or divide the project into smaller videos. " +
            "You can still save or back up your project."
        );
    }

    return body;
}
