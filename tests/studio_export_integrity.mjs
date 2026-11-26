import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { probeStudioExport } from "../studio/server/probeStudioExport.ts";

const binaries = process.env.TAA_REMOTION_BINARIES_DIR;
assert(binaries, "Set TAA_REMOTION_BINARIES_DIR to compatible media tools.");
const executable = join(binaries, process.platform === "win32" ? "ffprobe.exe" : "ffprobe");
const file = resolve(process.argv[2] ?? "out/mixed-media-acceptance/mixed-media.mp4");
const expected = { width: 360, height: 640, fps: 24, frames: 96, audioRequired: true };

const verified = await probeStudioExport(executable, file, expected);
assert.deepEqual(verified, {
    passed: true, width: 360, height: 640, fps: 24, frames: 96, durationSeconds: 4,
    sizeBytes: (await readFile(file)).length, videoCodec: "h264", audioCodec: "aac",
});
await assert.rejects(probeStudioExport(executable, file, { ...expected, width: 720 }), (error) => {
    assert.deepEqual(error.verification.issues, ["Expected 720 x 640, found 360 x 640"]);
    assert.match(error.verification.action, /retry/i);
    return true;
});

const directory = await mkdtemp(join(tmpdir(), "taa-integrity-test-"));
try {
    const bytes = await readFile(file);
    const truncated = join(directory, "truncated.mp4");
    await writeFile(truncated, bytes.subarray(0, Math.floor(bytes.length / 2)));
    await assert.rejects(probeStudioExport(executable, truncated, expected), (error) =>
        error.verification?.passed === false && error.verification.issues.length > 0);
} finally {
    await rm(directory, { recursive: true, force: true });
}
console.log("PASS: valid MP4 accepted, project mismatch and truncated MP4 rejected.");
