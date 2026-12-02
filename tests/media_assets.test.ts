
import assert from "node:assert/strict";
import { test } from "node:test";

import type { MediaAsset } from "../src/types/asset";
import type { DynamicVideoConfig } from "../src/types/scene";

import {
    MEDIA_ASSET_LIMITS,
} from "../src/config/mediaAssets";

import {
    getProjectAssets,
    getProjectAsset,
    getProjectAssetBytes,
    getRemainingAssetBytes,
    formatAssetSize,
    normalizeAssetName,
    validateAssetMetadata,
    registerProjectAsset,
    renameProjectAsset,
    getAssetUsageCount,
    removeProjectAsset,
} from "../studio/src/utils/mediaAssets";

function makeConfig(): DynamicVideoConfig {
    return {
        id: "media-test",
        title: "Media Asset Test",
        version: "1.0.0",
        settings: {
            width: 720,
            height: 1280,
            fps: 30,
            background: {
                type: "solid",
                color: "#EDEEF1",
            },
        },
        scenes: [
            {
                id: "scene-1",
                name: "Scene 1",
                durationInSeconds: 5,
                elements: [],
            },
        ],
    };
}

function makeAsset(
    id = "asset-1"
): MediaAsset {
    return {
        id,
        name: "Test Image",
        type: "image",
        mimeType: "image/png",
        src: "data:image/png;base64,AQID",
        sizeBytes: 3,
        width: 100,
        height: 100,
        createdAt: "2026-11-27T00:00:00.000Z",
    };
}

test("legacy projects have an empty asset library", () => {
    const config = makeConfig();

    assert.deepEqual(getProjectAssets(config), []);
    assert.equal(getProjectAssetBytes(config), 0);
    assert.equal(
        getRemainingAssetBytes(config),
        MEDIA_ASSET_LIMITS.project
    );
});

test("register asset without mutating original config", () => {
    const original = makeConfig();
    const asset = makeAsset();

    const updated = registerProjectAsset(original, asset);

    assert.equal(original.assets, undefined);
    assert.notEqual(updated, original);
    assert.deepEqual(getProjectAsset(updated, asset.id), asset);
    assert.equal(getProjectAssetBytes(updated), 3);
});

test("reject duplicate asset IDs", () => {
    const asset = makeAsset();
    const config = registerProjectAsset(makeConfig(), asset);

    assert.throws(
        () => registerProjectAsset(config, asset),
        /already exists/
    );
});

test("rename assets without mutation", () => {
    const config = registerProjectAsset(
        makeConfig(),
        makeAsset()
    );

    const updated = renameProjectAsset(
        config,
        "asset-1",
        "  New Name  "
    );

    assert.equal(
        getProjectAsset(config, "asset-1")?.name,
        "Test Image"
    );

    assert.equal(
        getProjectAsset(updated, "asset-1")?.name,
        "New Name"
    );
});

test("reject invalid names", () => {
    assert.throws(
        () => normalizeAssetName("   "),
        /empty/
    );

    assert.throws(
        () => normalizeAssetName("x".repeat(121)),
        /too long/
    );
});

test("reject invalid dimensions", () => {
    assert.throws(
        () => validateAssetMetadata({
            ...makeAsset(),
            width: 0,
        }),
        /dimensions/
    );

    assert.throws(
        () => validateAssetMetadata({
            ...makeAsset(),
            height: 4097,
        }),
        /dimensions/
    );
});

test("reject invalid file sizes", () => {
    assert.throws(
        () => validateAssetMetadata({
            ...makeAsset(),
            sizeBytes: 0,
        }),
        /file size/
    );

    assert.throws(
        () => validateAssetMetadata({
            ...makeAsset(),
            sizeBytes: MEDIA_ASSET_LIMITS.image + 1,
        }),
        /file size/
    );
});

test("reject mismatched embedded source", () => {
    assert.throws(
        () => validateAssetMetadata({
            ...makeAsset(),
            src: "https://example.com/image.png",
        }),
        /embedded asset source/
    );

    assert.throws(
        () => validateAssetMetadata({
            ...makeAsset(),
            src: "data:image/jpeg;base64,AQID",
        }),
        /embedded asset source/
    );
});

test("reject invalid base64 encoding", () => {
    assert.throws(
        () => validateAssetMetadata({
            ...makeAsset(),
            src: "data:image/png;base64,!!!!",
        }),
        /encoding/
    );
});

test("reject mismatched decoded size", () => {
    assert.throws(
        () => validateAssetMetadata({
            ...makeAsset(),
            sizeBytes: 2,
        }),
        /size does not match/
    );
});

test("reject invalid creation date", () => {
    assert.throws(
        () => validateAssetMetadata({
            ...makeAsset(),
            createdAt: "invalid-date",
        }),
        /creation date/
    );
});

test("reject excessive video duration", () => {
    assert.throws(
        () => validateAssetMetadata({
            ...makeAsset(),
            type: "video",
            mimeType: "video/mp4",
            src: "data:video/mp4;base64,AQID",
            durationInSeconds: 61,
        }),
        /video duration/
    );
});

test("enforce maximum asset count", () => {
    const config = makeConfig();

    config.assets = Array.from(
        { length: MEDIA_ASSET_LIMITS.maximumAssets },
        (_, index) => makeAsset(`asset-${index}`)
    );

    assert.throws(
        () => registerProjectAsset(
            config,
            makeAsset("extra-asset")
        ),
        /asset limit reached/
    );
});

test("enforce project storage limit", () => {
    const config = makeConfig();

    config.assets = [{
        ...makeAsset("existing-asset"),
        sizeBytes: MEDIA_ASSET_LIMITS.project,
    }];

    assert.equal(getRemainingAssetBytes(config), 0);

    assert.throws(
        () => registerProjectAsset(config, makeAsset()),
        /storage limit exceeded/
    );
});

test("delete unused asset without mutation", () => {
    const config = registerProjectAsset(
        makeConfig(),
        makeAsset()
    );

    assert.equal(
        getAssetUsageCount(config, "asset-1"),
        0
    );

    const updated = removeProjectAsset(config, "asset-1");

    assert.equal(getProjectAssets(config).length, 1);
    assert.equal(getProjectAssets(updated).length, 0);
});

test("protect referenced assets from deletion", () => {
    const config = registerProjectAsset(
        makeConfig(),
        makeAsset()
    );

    const referencedElement = {
        id: "element-1",
        type: "image" as const,
        position: { x: 50, y: 50 },
        assetId: "asset-1",
    };

    config.scenes[0].elements.push(referencedElement);

    assert.equal(
        getAssetUsageCount(config, "asset-1"),
        1
    );

    assert.throws(
        () => removeProjectAsset(config, "asset-1"),
        /Cannot delete asset/
    );
});

test("reject operations on missing assets", () => {
    const config = makeConfig();

    assert.throws(
        () => removeProjectAsset(config, "missing"),
        /Asset not found/
    );

    assert.throws(
        () => renameProjectAsset(config, "missing", "Name"),
        /Asset not found/
    );
});

test("format storage sizes correctly", () => {
    assert.equal(formatAssetSize(512), "512 B");
    assert.equal(formatAssetSize(1024), "1.0 KiB");
    assert.equal(formatAssetSize(1048576), "1.00 MiB");
});
