import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { probeStudioExport } from "../studio/server/probeStudioExport.ts";

const binaries = process.env.TAA_REMOTION_BINARIES_DIR;
function mediaTool(name) {
    const executable = process.platform === "win32" ? name + ".exe" : name;
    return binaries ? resolve(binaries, executable) : executable;
}
const executable = mediaTool("ffprobe");
const expected = { width: 360, height: 640, fps: 24, frames: 96, audioRequired: true };

const directory = await mkdtemp(join(tmpdir(), "taa-integrity-test-"));
try {
    const file = process.argv[2] ? resolve(process.argv[2]) : join(directory, "fixture.mp4");
    if (!process.argv[2]) {
        await promisify(execFile)(mediaTool("ffmpeg"), [
            "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=size=360x640:rate=24",
            "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000", "-t", "4",
            "-c:v", "libx264", "-threads:v", "1", "-pix_fmt", "yuv420p", "-c:a", "aac", file,
        ], { timeout: 30_000, windowsHide: true });
    }
    const bytes = await readFile(file);
    const verified = await probeStudioExport(executable, file, expected);
    assert.deepEqual(verified, {
        passed: true, width: 360, height: 640, fps: 24, frames: 96, durationSeconds: 4,
        sizeBytes: bytes.length, videoCodec: "h264", audioCodec: "aac",
    });
    await assert.rejects(probeStudioExport(executable, file, { ...expected, width: 720 }), (error) => {
        assert.deepEqual(error.verification.issues, ["Expected 720 × 640, found 360 × 640"]);
        assert.match(error.verification.action, /retry/i);
        return true;
    });
    const truncated = join(directory, "truncated.mp4");
    await writeFile(truncated, bytes.subarray(0, Math.floor(bytes.length / 2)));
    await assert.rejects(probeStudioExport(executable, truncated, expected), (error) =>
        error.verification?.passed === false && error.verification.issues.length > 0);
} finally {
    await rm(directory, { recursive: true, force: true });
}
console.log("PASS: valid MP4 accepted, project mismatch and truncated MP4 rejected.");
