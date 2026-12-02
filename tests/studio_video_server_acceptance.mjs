
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";

const server = await createServer({
    configFile: false,
    optimizeDeps: {
        noDiscovery: true,
        include: [],
    },
    server: {
        middlewareMode: true,
    },
    appType: "custom",
});

let passed = 0;

try {

    const {
        validateStudioVideo,
        StudioVideoValidationError,
    } = await server.ssrLoadModule(
        "/studio/server/validateStudioVideo.ts"
    );

    const fixtures = [
        ["h264.mp4", "video/mp4", "h264"],
        ["vp8.webm", "video/webm", "vp8"],
        ["vp9.webm", "video/webm", "vp9"],
    ];

    const directory = "out/video-acceptance/";

    for (const [filename, mime, codec] of fixtures) {

        const media = await readFile(
            directory + filename
        );

        const metadata = await validateStudioVideo(
            media,
            mime
        );

        assert.equal(metadata.codec, codec);
        assert.equal(metadata.mimeType, mime);
        assert.equal(metadata.width, 320);
        assert.equal(metadata.height, 240);
        assert.equal(metadata.fps, 24);
        assert.equal(metadata.sizeBytes, media.length);
        assert.equal(metadata.hasAudio, false);
        assert.equal(metadata.pixelFormat, "yuv420p");

        assert.ok(
            Math.abs(
                metadata.durationInSeconds - 2
            ) < 0.05
        );

        passed++;
        console.log(`PASS: ${filename}`);
    }

    const mp4 = await readFile(
        directory + "h264.mp4"
    );

    const webm = await readFile(
        directory + "vp8.webm"
    );

    async function reject(
        label,
        media,
        mime,
        status
    ) {

        await assert.rejects(
            () => validateStudioVideo(media, mime),
            (error) => {

                assert.ok(
                    error instanceof
                        StudioVideoValidationError
                );

                assert.equal(error.status, status);

                return true;
            }
        );

        passed++;
        console.log(`PASS: ${label}`);
    }

    await reject(
        "Empty video",
        Buffer.alloc(0),
        "video/mp4",
        400
    );

    await reject(
        "Unsupported MIME",
        mp4,
        "video/quicktime",
        415
    );

    await reject(
        "Oversized video",
        Buffer.alloc(20 * 1024 * 1024 + 1),
        "video/mp4",
        413
    );

    await reject(
        "MP4 disguised as WebM",
        mp4,
        "video/webm",
        400
    );

    await reject(
        "WebM disguised as MP4",
        webm,
        "video/mp4",
        400
    );

    await reject(
        "Truncated video",
        mp4.subarray(0, 12),
        "video/mp4",
        400
    );

    await reject(
        "Invalid binary contents",
        Buffer.from("not a valid video file"),
        "video/mp4",
        400
    );

    // Concurrent validation must be rejected.

    const pending = validateStudioVideo(
        mp4,
        "video/mp4"
    );

    try {
        await reject(
            "Concurrent validation",
            webm,
            "video/webm",
            409
        );
    } finally {
        await pending;
    }

    // Verify that the validation slot is released.

    const recovered = await validateStudioVideo(
        webm,
        "video/webm"
    );

    assert.equal(recovered.codec, "vp8");

    passed++;
    console.log("PASS: Recovery after concurrency rejection");

    assert.equal(passed, 12);

    console.log(
        `\nALL ${passed} SERVER VIDEO CHECKS PASSED`
    );

} finally {
    await server.close();
}
