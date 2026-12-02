
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const base = process.env.TAA_VIDEO_TEST_URL ?? "http://127.0.0.1:5174";

const endpoint =
    base + "/__taa/media/validate-video";

let passed = 0;

async function request(
    media,
    mime,
    options = {}
) {

    const {
        origin = base,
        method = "POST",
        headers = {},
    } = options;

    const response = await fetch(endpoint, {
        method,
        headers: {
            Origin: origin,
            "Content-Type": mime,
            ...headers,
        },
        ...(method === "POST"
            ? { body: media }
            : {}),
        signal: AbortSignal.timeout(35000),
    });

    return {
        status: response.status,
        body: await response.json(),
    };
}

async function accept(filename, mime, codec) {

    const media = await readFile(
        "out/video-acceptance/" + filename
    );

    const result = await request(media, mime);

    assert.equal(result.status, 200);
    assert.equal(result.body.ok, true);

    const metadata = result.body.metadata;

    assert.equal(metadata.codec, codec);
    assert.equal(metadata.width, 320);
    assert.equal(metadata.height, 240);
    assert.equal(metadata.sizeBytes, media.length);

    assert.ok(
        Math.abs(
            metadata.durationInSeconds - 2
        ) < 0.05
    );

    passed++;
    console.log(`PASS: ${filename}`);
}

async function reject(
    label,
    media,
    mime,
    expectedStatus,
    options = {}
) {

    const result = await request(
        media,
        mime,
        options
    );

    assert.equal(
        result.status,
        expectedStatus,
        JSON.stringify(result.body)
    );

    assert.equal(result.body.ok, false);

    assert.equal(
        typeof result.body.error,
        "string"
    );

    assert.equal(
        "metadata" in result.body,
        false
    );

    passed++;
    console.log(`PASS: ${label}`);
}

await accept(
    "h264.mp4",
    "video/mp4",
    "h264"
);

await accept(
    "vp8.webm",
    "video/webm",
    "vp8"
);

await accept(
    "vp9.webm",
    "video/webm",
    "vp9"
);

const mp4 = await readFile(
    "out/video-acceptance/h264.mp4"
);

await reject(
    "Cross-origin request",
    mp4,
    "video/mp4",
    403,
    { origin: "https://example.com" }
);

await reject(
    "Cross-site request",
    mp4,
    "video/mp4",
    403,
    {
        headers: {
            "Sec-Fetch-Site": "cross-site",
        },
    }
);

await reject(
    "Unsupported HTTP method",
    undefined,
    "video/mp4",
    405,
    { method: "GET" }
);

await reject(
    "Unsupported MIME type",
    mp4,
    "video/quicktime",
    415
);

await reject(
    "Unsupported content encoding",
    mp4,
    "video/mp4",
    415,
    {
        headers: {
            "Content-Encoding": "gzip",
        },
    }
);

await reject(
    "Empty upload",
    Buffer.alloc(0),
    "video/mp4",
    400
);

await reject(
    "Oversized upload",
    Buffer.alloc(20 * 1024 * 1024 + 1),
    "video/mp4",
    413
);

await reject(
    "Incorrect container",
    mp4,
    "video/webm",
    400
);

await reject(
    "Truncated video",
    mp4.subarray(0, 12),
    "video/mp4",
    400
);

// Recovery following rejected requests.
for (const [name, mime] of [
    ["truncated-h264.mp4", "video/mp4"],
    ["truncated-vp8.webm", "video/webm"],
    ["truncated-vp9.webm", "video/webm"],
]) {
    await reject(name, await readFile("out/video-security/" + name), mime, 400);
}

await accept(
    "h264.mp4",
    "video/mp4",
    "h264"
);

// Existing production endpoint remains available.

const profiles = await fetch(
    base + "/__taa/export/profiles",
    {
        signal: AbortSignal.timeout(10000),
    }
);

assert.equal(profiles.status, 200);

const catalog = await profiles.json();

assert.ok(Array.isArray(catalog.profiles));
assert.ok(catalog.profiles.length > 0);

passed++;
console.log("PASS: Existing production profiles");

assert.equal(passed, 17);

console.log(
    `\nALL ${passed} VIDEO HTTP CHECKS PASSED`
);
