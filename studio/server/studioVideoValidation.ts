
import type {
    IncomingMessage,
    ServerResponse,
} from "node:http";

import {
    MEDIA_ASSET_LIMITS,
    VIDEO_UPLOAD_MS,
} from "../../src/config/mediaAssets";

import {
    validateStudioVideo,
    StudioVideoValidationError,
} from "./validateStudioVideo";


let requestActive = false;

function respond(
    response: ServerResponse,
    status: number,
    body: object
): void {

    if (
        response.destroyed ||
        response.headersSent
    ) {
        return;
    }

    response.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
    });

    response.end(JSON.stringify(body));
}

function fail(
    response: ServerResponse,
    status: number,
    error: string
): void {

    respond(response, status, {
        ok: false,
        error,
    });
}

function readVideoBody(
    request: IncomingMessage
): Promise<Buffer> {

    return new Promise((resolve, reject) => {

        const chunks: Buffer[] = [];

        let size = 0;
        let settled = false;

        const timeout = setTimeout(() => {
            finish(
                new StudioVideoValidationError(
                    "Video upload timed out.",
                    408
                )
            );
        }, VIDEO_UPLOAD_MS);

        function cleanup(): void {

            clearTimeout(timeout);

            request.removeListener("data", onData);
            request.removeListener("end", onEnd);
            request.removeListener("aborted", onAborted);
            request.removeListener("error", onError);
        }

        function finish(error?: Error): void {

            if (settled) return;

            settled = true;
            cleanup();

            if (error) {
                chunks.length = 0;
                request.resume();
                reject(error);
                return;
            }

            resolve(Buffer.concat(chunks, size));
        }

        function onData(chunk: Buffer): void {

            const bytes = Buffer.isBuffer(chunk)
                ? chunk
                : Buffer.from(chunk);

            size += bytes.length;

            if (size > MEDIA_ASSET_LIMITS.video) {
                finish(
                    new StudioVideoValidationError(
                        "Video exceeds the 20 MiB file size limit.",
                        413
                    )
                );
                return;
            }

            chunks.push(bytes);
        }

        function onEnd(): void {
            finish();
        }

        function onAborted(): void {

            finish(
                new StudioVideoValidationError(
                    "Video upload was interrupted.",
                    400
                )
            );
        }

        function onError(): void {

            finish(
                new StudioVideoValidationError(
                    "Video upload could not be read.",
                    400
                )
            );
        }

        request.on("data", onData);
        request.once("end", onEnd);
        request.once("aborted", onAborted);
        request.once("error", onError);
    });
}

export async function handleStudioVideoValidation(
    request: IncomingMessage,
    response: ServerResponse,
    exportActive: () => boolean
): Promise<void> {

    const host = request.headers.host ?? "";
    const origin = request.headers.origin;

    if (
        !/^127\.0\.0\.1:\d+$/.test(host) ||
        origin !== `http://${host}` ||
        request.headers["sec-fetch-site"] === "cross-site"
    ) {
        request.resume();

        fail(
            response,
            403,
            "Open Studio at its local 127.0.0.1 address."
        );

        return;
    }

    if (request.method !== "POST") {
        request.resume();

        fail(
            response,
            405,
            "Video validation requires POST."
        );

        return;
    }

    const mimeType = request.headers["content-type"];

    if (
        mimeType !== "video/mp4" &&
        mimeType !== "video/webm"
    ) {
        request.resume();

        fail(
            response,
            415,
            "Only MP4 and WebM are supported."
        );

        return;
    }

    const encoding = request.headers["content-encoding"];

    if (encoding && encoding !== "identity") {
        request.resume();

        fail(
            response,
            415,
            "Compressed video requests are unsupported."
        );

        return;
    }

    const length = request.headers["content-length"];

    if (length !== undefined) {

        const size = Number(length);

        if (
            !/^\d+$/.test(length) ||
            !Number.isSafeInteger(size) ||
            size <= 0
        ) {
            request.resume();

            fail(response, 400, "Invalid video size.");
            return;
        }

        if (size > MEDIA_ASSET_LIMITS.video) {
            request.resume();

            fail(
                response,
                413,
                "Video exceeds the 20 MiB file size limit."
            );

            return;
        }
    }

    if (requestActive || exportActive()) {
        request.resume();

        fail(
            response,
            409,
            "Studio is busy. Wait for the current operation."
        );

        return;
    }

    requestActive = true;
    const cancellation = new AbortController();
    const cancel = () => cancellation.abort();
    response.once("close", cancel);

    try {

        const media = await readVideoBody(request);

        if (response.destroyed) return;

        if (
            length !== undefined &&
            media.length !== Number(length)
        ) {
            throw new StudioVideoValidationError(
                "Video upload length does not match.",
                400
            );
        }

        if (exportActive()) {
            throw new StudioVideoValidationError(
                "Studio has an active export.",
                409
            );
        }

        const metadata = await validateStudioVideo(
            media,
            mimeType,
            cancellation.signal
        );

        respond(response, 200, {
            ok: true,
            metadata,
        });

    } catch (error) {

        if (
            error instanceof StudioVideoValidationError
        ) {
            fail(
                response,
                error.status,
                error.message
            );
        } else {

            console.error(
                "[Studio video endpoint]",
                error
            );

            fail(
                response,
                503,
                "Video validation is unavailable."
            );
        }

    } finally {
        response.removeListener("close", cancel);
        requestActive = false;
    }
}

export function isVideoValidationActive(): boolean {
    return requestActive;
}
