
import assert from "node:assert/strict";
import { test } from "node:test";

import {
    validateProjectMedia,
    validateImageReference,
} from "../studio/src/utils/validateProjectMedia";

import {
    createMediaAssetIndex,
    resolveImageSource,
    resolveVisualAsset,
    resolveRasterAsset,
} from "../src/engine/resolveMediaAsset";

import type {
    SvgMediaAsset,
    RasterMediaAsset,
    VideoMediaAsset,
} from "../src/types/asset";

const SVG = `
<svg xmlns="http://www.w3.org/2000/svg"
     viewBox="0 0 200 100">
    <rect width="200" height="100" fill="#FBC32E"/>
</svg>
`.trim();

const PNG =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=";

function makeSvg(
    source = SVG
): SvgMediaAsset {
    const bytes = Buffer.from(source, "utf8");

    return {
        id: "svg-1",
        name: "Test SVG.svg",
        type: "svg",
        mimeType: "image/svg+xml",
        src: `data:image/svg+xml;base64,${bytes.toString("base64")}`,
        sizeBytes: bytes.length,
        width: 200,
        height: 100,
        createdAt: "2026-11-30T00:00:00.000Z",
    };
}

function makeRaster(): RasterMediaAsset {
    return {
        id: "raster-1",
        name: "Test PNG.png",
        type: "image",
        mimeType: "image/png",
        src: `data:image/png;base64,${PNG}`,
        sizeBytes: Buffer.from(PNG, "base64").length,
        width: 1,
        height: 1,
        createdAt: "2026-11-30T00:00:00.000Z",
    };
}

function makeImage(assetId = "svg-1") {
    return {
        id: "image-1",
        type: "image" as const,
        position: { x: 50, y: 50 },
        assetId,
    };
}

test("valid SVG project media is indexed", () => {
    const asset = makeSvg();
    const index = validateProjectMedia([asset]);

    assert.deepEqual(index.get(asset.id), asset);
});

test("mixed raster and SVG media is accepted", () => {
    const index = validateProjectMedia([
        makeSvg(),
        makeRaster(),
    ]);

    assert.equal(index.size, 2);
});

test("duplicate SVG asset IDs are rejected", () => {
    assert.throws(() =>
        validateProjectMedia([makeSvg(), makeSvg()])
    );
});

test("duplicate IDs across media types are rejected", () => {
    assert.throws(() =>
        validateProjectMedia([
            makeSvg(),
            { ...makeRaster(), id: "svg-1" },
        ])
    );
});

test("incorrect SVG width is rejected", () => {
    assert.throws(() =>
        validateProjectMedia([
            { ...makeSvg(), width: 201 },
        ])
    );
});

test("incorrect SVG height is rejected", () => {
    assert.throws(() =>
        validateProjectMedia([
            { ...makeSvg(), height: 101 },
        ])
    );
});

test("incorrect SVG file size is rejected", () => {
    const asset = makeSvg();

    assert.throws(() =>
        validateProjectMedia([
            { ...asset, sizeBytes: asset.sizeBytes + 1 },
        ])
    );
});

test("incorrect SVG MIME type is rejected", () => {
    assert.throws(() =>
        validateProjectMedia([
            { ...makeSvg(), mimeType: "image/png" },
        ])
    );
});

test("unsafe embedded SVG is rejected", () => {
    const unsafe = SVG.replace(
        "</svg>",
        "<script>alert(1)</script></svg>"
    );

    assert.throws(() =>
        validateProjectMedia([makeSvg(unsafe)])
    );
});

test("external SVG references are rejected", () => {
    const unsafe = SVG.replace(
        "</svg>",
        '<image href="https://example.com/image.png"/></svg>'
    );

    assert.throws(() =>
        validateProjectMedia([makeSvg(unsafe)])
    );
});

test("valid SVG element references are accepted", () => {
    const index = validateProjectMedia([makeSvg()]);

    assert.doesNotThrow(() =>
        validateImageReference(makeImage(), index)
    );
});

test("missing SVG references are rejected", () => {
    const index = validateProjectMedia([makeSvg()]);

    assert.throws(() =>
        validateImageReference(
            makeImage("missing-svg"),
            index
        )
    );
});

test("conflicting SVG element sources are rejected", () => {
    const asset = makeSvg();
    const index = validateProjectMedia([asset]);

    assert.throws(() =>
        validateImageReference(
            { ...makeImage(), src: asset.src },
            index
        )
    );
});

test("visual resolver accepts SVG assets", () => {
    const asset = makeSvg();
    const index = createMediaAssetIndex([asset]);

    assert.deepEqual(
        resolveVisualAsset(asset.id, index),
        asset
    );
});

test("visual resolver accepts raster assets", () => {
    const asset = makeRaster();
    const index = createMediaAssetIndex([asset]);

    assert.deepEqual(
        resolveVisualAsset(asset.id, index),
        asset
    );
});

test("image renderer resolves SVG sources", () => {
    const asset = makeSvg();
    const index = createMediaAssetIndex([asset]);

    assert.equal(
        resolveImageSource(makeImage(), index),
        asset.src
    );
});

test("multiple SVG elements reuse one asset", () => {
    const asset = makeSvg();
    const index = createMediaAssetIndex([asset]);

    const first = makeImage();
    const second = {
        ...makeImage(),
        id: "image-2",
    };

    assert.equal(
        resolveImageSource(first, index),
        resolveImageSource(second, index)
    );

    assert.equal(index.size, 1);
});

test("raster-only resolver rejects SVG assets", () => {
    const index = createMediaAssetIndex([makeSvg()]);

    assert.throws(() =>
        resolveRasterAsset("svg-1", index)
    );
});

test("visual resolver rejects video assets", () => {
    const video: VideoMediaAsset = {
        id: "video-1",
        name: "Video.mp4",
        type: "video",
        mimeType: "video/mp4",
        src: "data:video/mp4;base64,AA==",
        sizeBytes: 1,
        width: 200,
        height: 100,
        durationInSeconds: 1,
        createdAt: "2026-11-30T00:00:00.000Z",
    };

    const index = createMediaAssetIndex([video]);

    assert.throws(() =>
        resolveVisualAsset(video.id, index)
    );
});

test("legacy raster resolution remains supported", () => {
    const asset = makeRaster();

    assert.equal(
        resolveImageSource({
            id: "legacy-image",
            type: "image",
            position: { x: 50, y: 50 },
            src: asset.src,
        }),
        asset.src
    );
});
