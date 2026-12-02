import assert from "node:assert/strict";
import test from "node:test";
import { getVideoClipTiming } from "../src/engine/videoClipTiming.ts";

test("converts source seconds with composition FPS and caps the visible timeline", () => {
    assert.deepEqual(getVideoClipTiming({ sourceStart: .5, sourceEnd: 1.5 }, 2, 30, 18),
        { trimBefore: 15, trimAfter: 45, durationInFrames: 18 });
    assert.deepEqual(getVideoClipTiming({}, 2, 24, 120),
        { trimBefore: 0, trimAfter: 48, durationInFrames: 48 });
});

test("continues the same trimmed source after a timeline split", () => {
    const trim = { sourceStart: .5, sourceEnd: 1.5 };
    assert.deepEqual(getVideoClipTiming({ ...trim, animationOffset: 12 }, 2, 30, 60),
        { trimBefore: 27, trimAfter: 45, durationInFrames: 18 });
    assert.equal(getVideoClipTiming({ ...trim, animationOffset: 30 }, 2, 30, 60).durationInFrames, 0);
});

test("rejects out-of-bounds, empty, non-finite and sub-frame trims", () => {
    for (const trim of [{ sourceStart: -1 }, { sourceEnd: 3 }, { sourceStart: 2 },
        { sourceEnd: Infinity }, { sourceEnd: .001 }]) {
        assert.throws(() => getVideoClipTiming(trim, 2, 30, 60), /trim/i);
    }
});
