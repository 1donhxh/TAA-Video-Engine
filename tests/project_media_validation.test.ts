
import assert from "node:assert/strict";
import { test } from "node:test";

import {
    validateProjectMedia,
    validateImageReference,
} from "../studio/src/utils/validateProjectMedia";

import {
    createMediaAssetIndex,
    resolveImageSource,
} from "../src/engine/resolveMediaAsset";

import {
    EXPORT_REQUEST_LIMIT_BYTES,
    serializeExportRequest,
} from "../src/config/exportLimits";

import type { RasterMediaAsset } from "../src/types/asset";
import type { SceneElement } from "../src/types/scene";

const PNG =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=";

function makeAsset(): RasterMediaAsset {
    return {
        id: "asset-1",
        name: "Test PNG",
        type: "image",
        mimeType: "image/png",
        src: `data:image/png;base64,${PNG}`,
        sizeBytes: Buffer.from(PNG, "base64").length,
        width: 1,
        height: 1,
        createdAt: "2026-11-27T00:00:00.000Z",
    };
}

function makeImage(assetId = "asset-1") {
    return {
        id: "image-1",
        type: "image" as const,
        position: { x: 50, y: 50 },
        assetId,
    };
}

test("legacy projects accept an absent media library", () => {
    assert.equal(validateProjectMedia(undefined).size, 0);
});

test("empty media libraries are accepted", () => {
    assert.equal(validateProjectMedia([]).size, 0);
});

test("valid raster metadata is indexed", () => {
    const asset = makeAsset();
    const index = validateProjectMedia([asset]);

    assert.deepEqual(index.get(asset.id), asset);
});

test("reject duplicate reusable asset IDs", () => {
    assert.throws(() => {
        validateProjectMedia([makeAsset(), makeAsset()]);
    });
});

test("reject invalid media library structure", () => {
    for (const value of [null, {}, "invalid", 123]) {
        assert.throws(() => validateProjectMedia(value));
    }
});

test("reject mismatched image format", () => {
    assert.throws(() => {
        validateProjectMedia([{
            ...makeAsset(),
            mimeType: "image/jpeg",
            src: `data:image/jpeg;base64,${PNG}`,
        }]);
    });
});

test("reject incorrect declared file size", () => {
    const asset = makeAsset();

    assert.throws(() => {
        validateProjectMedia([{
            ...asset,
            sizeBytes: asset.sizeBytes + 1,
        }]);
    });
});

test("reject invalid declared dimensions", () => {
    for (const width of [0, -1, 1.5, 4097]) {
        assert.throws(() => {
            validateProjectMedia([{
                ...makeAsset(),
                width,
            }]);
        });
    }
});

test("accept valid reusable image references", () => {
    const index = validateProjectMedia([makeAsset()]);

    assert.doesNotThrow(() => {
        validateImageReference(makeImage(), index);
    });
});

test("reject missing reusable image references", () => {
    const index = validateProjectMedia([makeAsset()]);

    assert.throws(() => {
        validateImageReference(makeImage("missing"), index);
    });
});

test("reject conflicting image sources", () => {
    const index = validateProjectMedia([makeAsset()]);

    assert.throws(() => {
        validateImageReference({
            ...makeImage(),
            src: makeAsset().src,
        }, index);
    });
});

test("reject images without a source", () => {
    assert.throws(() => {
        validateImageReference({
            id: "image-1",
            type: "image",
        }, new Map());
    });
});

test("accept legacy direct image sources", () => {
    assert.doesNotThrow(() => {
        validateImageReference({
            id: "image-1",
            type: "image",
            src: "images/example.png",
        }, new Map());
    });
});

test("renderer resolves reusable raster source", () => {
    const asset = makeAsset();
    const index = createMediaAssetIndex([asset]);

    assert.equal(
        resolveImageSource(makeImage(), index),
        asset.src
    );
});

test("renderer rejects unresolved asset references", () => {
    assert.throws(() => {
        resolveImageSource(
            makeImage("missing"),
            createMediaAssetIndex([])
        );
    });
});

test("renderer preserves legacy direct sources", () => {
    const element = {
        id: "legacy-image",
        type: "image",
        position: { x: 50, y: 50 },
        src: "images/example.png",
    } satisfies SceneElement;

    assert.equal(
        resolveImageSource(
            element,
            createMediaAssetIndex([])
        ),
        element.src
    );
});

test("renderer rejects conflicting sources", () => {
    const element = {
        ...makeImage(),
        src: makeAsset().src,
    } as unknown as Extract<
        SceneElement,
        { type: "image" }
    >;

    assert.throws(() => {
        resolveImageSource(
            element,
            createMediaAssetIndex([makeAsset()])
        );
    });
});

test("export serialization preserves Unicode", () => {
    const config = {
        title: "Jamaica \u{1F1EF}\u{1F1F2}",
        text: "\u00E9 \u00F7 \u{1F4A1}",
    };

    const body = serializeExportRequest(config);

    assert.deepEqual(JSON.parse(body), config);
    assert.equal(
        new TextEncoder().encode(body).byteLength,
        Buffer.byteLength(body, "utf8")
    );
});

test("reject unserializable export configuration", () => {
    assert.throws(() => {
        serializeExportRequest(undefined);
    });

    const circular: Record<string, unknown> = {};
    circular.self = circular;

    assert.throws(() => {
        serializeExportRequest(circular);
    });
});

test("accept export immediately below size limit", () => {
    const value = "a".repeat(
        EXPORT_REQUEST_LIMIT_BYTES - 3
    );

    const body = serializeExportRequest(value);

    assert.equal(
        Buffer.byteLength(body, "utf8"),
        EXPORT_REQUEST_LIMIT_BYTES - 1
    );
});

test("accept export exactly at size limit", () => {
    const value = "a".repeat(
        EXPORT_REQUEST_LIMIT_BYTES - 2
    );

    const body = serializeExportRequest(value);

    assert.equal(
        Buffer.byteLength(body, "utf8"),
        EXPORT_REQUEST_LIMIT_BYTES
    );
});

test("reject export one byte above size limit", () => {
    const value = "a".repeat(
        EXPORT_REQUEST_LIMIT_BYTES - 1
    );

    assert.throws(
        () => serializeExportRequest(value),
        /exceeds the 64 MiB export limit/
    );
});

test("export limit counts Unicode bytes rather than characters", () => {
    const value = "\u00E9".repeat(
        EXPORT_REQUEST_LIMIT_BYTES / 2
    );

    assert.throws(
        () => serializeExportRequest(value),
        /exceeds the 64 MiB export limit/
    );
});
