
import assert from "node:assert/strict";
import { test } from "node:test";

import {
    isVideoMimeType,
    validateVideoFileSize,
    validateVideoSignature,
    validateVideoFile,
} from "../studio/src/utils/validateVideo";

const MIB = 1024 * 1024;

const mp4Header = new Uint8Array([
    0, 0, 0, 24,
    0x66, 0x74, 0x79, 0x70,
    0x69, 0x73, 0x6f, 0x6d,
]);

const webmHeader = new Uint8Array([
    0x1a, 0x45, 0xdf, 0xa3,
    0x9f, 0x42, 0x86, 0x81,
    0x01, 0x42, 0xf7, 0x81,
]);

const pngHeader = new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10,
    0, 0, 0, 0,
]);

// MIME validation

test("accepts MP4 MIME type", () => {
    assert.equal(
        isVideoMimeType("video/mp4"),
        true
    );
});

test("accepts WebM MIME type", () => {
    assert.equal(
        isVideoMimeType("video/webm"),
        true
    );
});

test("rejects unsupported MIME types", () => {
    for (const mime of [
        "video/quicktime",
        "video/x-msvideo",
        "video/x-matroska",
        "image/png",
        "audio/mpeg",
        "",
    ]) {
        assert.equal(isVideoMimeType(mime), false);
    }
});

// File size validation

test("accepts minimum positive file size", () => {
    assert.doesNotThrow(() =>
        validateVideoFileSize(1)
    );
});

test("accepts exactly 20 MiB", () => {
    assert.doesNotThrow(() =>
        validateVideoFileSize(20 * MIB)
    );
});

test("rejects empty file", () => {
    assert.throws(
        () => validateVideoFileSize(0),
        /empty or invalid/i
    );
});

test("rejects negative file size", () => {
    assert.throws(
        () => validateVideoFileSize(-1),
        /empty or invalid/i
    );
});

test("rejects fractional file size", () => {
    assert.throws(
        () => validateVideoFileSize(1.5),
        /empty or invalid/i
    );
});

test("rejects nonfinite file sizes", () => {
    for (const size of [
        NaN,
        Infinity,
        -Infinity,
    ]) {
        assert.throws(
            () => validateVideoFileSize(size),
            /empty or invalid/i
        );
    }
});

test("rejects file exceeding 20 MiB", () => {
    assert.throws(
        () => validateVideoFileSize(20 * MIB + 1),
        /20 MiB/i
    );
});

// Container signature validation

test("accepts preliminary MP4 signature", () => {
    assert.doesNotThrow(() =>
        validateVideoSignature(
            mp4Header,
            "video/mp4"
        )
    );
});

test("accepts preliminary WebM signature", () => {
    assert.doesNotThrow(() =>
        validateVideoSignature(
            webmHeader,
            "video/webm"
        )
    );
});

test("rejects MP4 declared as WebM", () => {
    assert.throws(
        () => validateVideoSignature(
            mp4Header,
            "video/webm"
        ),
        /declared format/i
    );
});

test("rejects WebM declared as MP4", () => {
    assert.throws(
        () => validateVideoSignature(
            webmHeader,
            "video/mp4"
        ),
        /declared format/i
    );
});

test("rejects PNG declared as video", () => {
    for (const mime of [
        "video/mp4",
        "video/webm",
    ]) {
        assert.throws(
            () => validateVideoSignature(
                pngHeader,
                mime
            ),
            /declared format/i
        );
    }
});

test("rejects incomplete video header", () => {
    assert.throws(
        () => validateVideoSignature(
            mp4Header.slice(0, 8),
            "video/mp4"
        ),
        /incomplete/i
    );
});

test("rejects unsupported signature MIME", () => {
    assert.throws(
        () => validateVideoSignature(
            mp4Header,
            "video/quicktime"
        ),
        /only MP4 and WebM/i
    );
});

// File-level preliminary validation

test("accepts File with MP4 signature", async () => {
    const file = new File(
        [mp4Header],
        "fixture.mp4",
        { type: "video/mp4" }
    );

    await assert.doesNotReject(
        () => validateVideoFile(file)
    );
});

test("accepts File with WebM signature", async () => {
    const file = new File(
        [webmHeader],
        "fixture.webm",
        { type: "video/webm" }
    );

    await assert.doesNotReject(
        () => validateVideoFile(file)
    );
});

test("rejects empty video File", async () => {
    const file = new File(
        [],
        "empty.mp4",
        { type: "video/mp4" }
    );

    await assert.rejects(
        () => validateVideoFile(file),
        /empty or invalid/i
    );
});

test("rejects disguised image File", async () => {
    const file = new File(
        [pngHeader],
        "disguised.mp4",
        { type: "video/mp4" }
    );

    await assert.rejects(
        () => validateVideoFile(file),
        /declared format/i
    );
});

test("rejects unsupported video File", async () => {
    const file = new File(
        [mp4Header],
        "fixture.mov",
        { type: "video/quicktime" }
    );

    await assert.rejects(
        () => validateVideoFile(file),
        /only MP4 and WebM/i
    );
});
