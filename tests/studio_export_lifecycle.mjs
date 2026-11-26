import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const source = process.env.TAA_REMOTION_BINARIES_DIR;
assert(source, "Set TAA_REMOTION_BINARIES_DIR to compatible Remotion tools for this test.");
const output = resolve("out/mixed-media-acceptance");
const config = await readFile(join(output, "mixed-media-project.json"));
const sandbox = await mkdtemp(join(output, "export-lifecycle-"));
const tools = join(sandbox, "tools");
const scratch = join(sandbox, "scratch");
const diagnostics = process.argv.includes("--diagnostics");
const probeControl = join(sandbox, "probe-control");
const preload = join(sandbox, "probe-control.cjs");
await cp(source, tools, { recursive: true });
await mkdir(scratch);
if (diagnostics) await writeFile(preload, `
const childProcess = require("node:child_process");
const { syncBuiltinESMExports } = require("node:module");
const { promisify } = require("node:util");
const { readFile, truncate } = require("node:fs/promises");
const { setTimeout: delay } = require("node:timers/promises");
const run = promisify(childProcess.execFile);
const execFile = childProcess.execFile;
childProcess.execFile = (...args) => execFile(...args);
// Intercept only Studio's final probe. The render worker uses real tools.
childProcess.execFile[promisify.custom] = async (file, args, options) => {
    if (args.includes("-count_packets")) {
        const mode = await readFile(${JSON.stringify(probeControl)}, "utf8").catch(() => "");
        if (mode === "hold") await delay(15000, undefined, { signal: options.signal });
        if (mode === "truncate") await truncate(args.at(-1), 8);
    }
    return run(file, args, options);
};
syncBuiltinESMExports();
`);
const ffmpeg = join(tools, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
const hidden = ffmpeg + ".disabled";
await rename(ffmpeg, hidden);

// Reserve a loopback port before starting Vite.
const listener = createServer();
listener.listen(0, "127.0.0.1");
await once(listener, "listening");
const { port } = listener.address();
await new Promise((done) => listener.close(done));
const base = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, [...(diagnostics ? ["--require", preload] : []), "node_modules/vite/bin/vite.js", "--config",
    "studio/vite.config.ts", "--port", String(port)], {
    env: { ...process.env, TAA_REMOTION_BINARIES_DIR: tools, TMP: scratch, TEMP: scratch, TMPDIR: scratch },
    stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
for (const stream of [server.stdout, server.stderr]) {
    stream.setEncoding("utf8").on("data", (data) => { logs += data; });
}

const jobs = "/__taa/export/jobs";
async function request(path, method = "GET", body, preset) {
    try {
        return await fetch(base + path, {
            method, body, signal: AbortSignal.timeout(path === "/__taa/export" ? 180_000 : 45_000),
            headers: {
                Origin: base, Connection: "close", ...(body ? { "Content-Type": "application/json" } : {}),
                ...(preset === undefined ? {} : { "x-taa-export-preset": preset }),
            },
        });
    } catch (error) {
        throw new Error(method + " " + path + " did not respond.", { cause: error });
    }
}
async function until(read, check, label) {
    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline) {
        if (server.exitCode !== null) throw new Error("Vite exited while waiting for " + label);
        const value = await read();
        if (check(value)) return value;
        await delay(250);
    }
    throw new Error("Timed out waiting for " + label);
}

async function make(path = jobs, body = path === jobs ? config : undefined, preset, expected = preset ?? "high") {
    const response = await request(path, "POST", body, preset);
    assert.equal(response.status, 202, await response.clone().text());
    const job = await response.json();
    assert.equal(job.preset, expected);
    return jobs + "/" + job.id;
}

async function state(path) {
    const response = await request(path);
    assert.equal(response.status, 200);
    return response.json();
}

function waitFor(path, predicate, label) {
    return until(async () => {
        const job = await state(path);
        if (job.state === "failed" && !predicate(job)) throw Error(job.error);
        return job;
    }, predicate, label);
}

async function noExportFiles() {
    await until(() => readdir(scratch), (files) => !files.some((name) => name.startsWith("taa-export-")), "temporary file cleanup");
}

try {
    await until(() => fetch(base, { signal: AbortSignal.timeout(3000), headers: { Connection: "close" } })
        .catch((error) => {
            if (error.cause?.code === "EACCES" || error.cause?.code === "EPERM") {
                throw new Error("Loopback access to the local Vite server was denied.", { cause: error });
            }
            return null;
        }), (response) => response?.ok, "Vite");
    const unknownPreset = await request(jobs, "POST", config, "toString");
    assert.equal(unknownPreset.status, 400);
    assert.match((await unknownPreset.json()).error, /unknown export quality preset/i);
    const defaultJob = await make(jobs, config, undefined, "balanced");
    await waitFor(defaultJob, (job) => job.state === "failed", "default preset snapshot");
    const broken = await make(jobs, config, "high");
    const failure = await waitFor(broken, (job) => job.state === "failed", "preflight failure");
    assert.match(failure.error, /ffmpeg is missing, invalid, or crashed/i);
    console.log("Missing FFmpeg produced an actionable failure.");
    await noExportFiles();
    await writeFile(ffmpeg, "Invalid executable test.");
    const invalid = await make(broken + "/retry");
    const invalidFailure = await waitFor(invalid, (job) => job.state === "failed", "invalid executable failure");
    assert.match(invalidFailure.error, /ffmpeg is missing, invalid, or crashed/i);
    await rm(ffmpeg);
    await rename(hidden, ffmpeg);
    const rendering = await make(invalid + "/retry");
    const progress = await waitFor(rendering, (job) => job.state === "rendering" && job.frames > 0, "render progress");
    assert.equal(progress.total, 96);
    assert(progress.frames < progress.total);
    console.log("Observed " + progress.frames + "/" + progress.total + " rendered frames.");
    assert.equal((await request(jobs, "POST", config)).status, 409);
    console.log("Duplicate export rejected.");
    assert.equal((await request(rendering, "DELETE")).status, 202);
    await waitFor(rendering, (job) => job.state === "cancelled", "cancellation");
    console.log("Active renderer cancelled.");
    await noExportFiles();
    const retry = await make(rendering + "/retry");
    const finished = await waitFor(retry, (job) => job.state === "completed", "successful retry");
    assert.equal(finished.frames, 96);
    assert.equal(finished.preset, "high");
    assert.equal(finished.total, 96);
    assert.deepEqual(finished.verification, {
        passed: true, width: 360, height: 640, fps: 24, frames: 96, durationSeconds: 4,
        sizeBytes: finished.verification?.sizeBytes, videoCodec: "h264", audioCodec: "aac",
    });
    const download = await request(retry + "/download");
    assert.equal(download.status, 200);
    assert.equal(download.headers.get("content-type"), "video/mp4");
    assert.equal(Number(download.headers.get("content-length")), finished.verification.sizeBytes);
    await writeFile(join(output, "lifecycle-retry.mp4"), Buffer.from(await download.arrayBuffer()));
    await noExportFiles();
    if (diagnostics) {
        const silentConfig = JSON.parse(config);
        silentConfig.settings.audio = { narration: { enabled: false }, music: { enabled: false },
            soundEffects: { enabled: false } };
        const silent = await make(jobs, JSON.stringify(silentConfig), "balanced");
        const silentResult = await waitFor(silent, (job) => job.state === "completed", "silent verification");
        assert.equal(silentResult.verification.passed, true);
        assert.equal(silentResult.verification.audioCodec, null);
        const silentDownload = await request(silent + "/download");
        assert.equal(silentDownload.status, 200);
        await silentDownload.arrayBuffer();
        await noExportFiles();
        const legacy = await request("/__taa/export", "POST", config);
        assert.equal(legacy.status, 200, await legacy.clone().text());
        assert.equal(legacy.headers.get("content-type"), "video/mp4");
        await legacy.arrayBuffer();
        await noExportFiles();
        await writeFile(probeControl, "truncate");
        const corrupt = await make(jobs, config, "balanced");
        const corruptResult = await waitFor(corrupt, (job) => job.state === "failed", "integrity rejection");
        assert.equal(corruptResult.verification.passed, false);
        assert.match(corruptResult.verification.action, /retry/i);
        assert.equal((await request(corrupt + "/download")).status, 409);
        await noExportFiles();
        await writeFile(probeControl, "hold");
        const held = await make(corrupt + "/retry", undefined, undefined, "balanced");
        await waitFor(held, (job) => job.state === "verifying", "held verification");
        assert.equal((await request(held, "DELETE")).status, 202);
        const cancelled = await waitFor(held, (job) => job.state === "cancelled", "probe cancellation");
        assert.equal(cancelled.verification, undefined);
        await noExportFiles();
        await rm(probeControl);
        const recovered = await make(held + "/retry", undefined, undefined, "balanced");
        const recoveredResult = await waitFor(recovered, (job) => job.state === "completed", "original snapshot retry");
        assert.deepEqual(recoveredResult.verification, finished.verification &&
            { ...finished.verification, sizeBytes: recoveredResult.verification?.sizeBytes });
        const recoveredDownload = await request(recovered + "/download");
        assert.equal(recoveredDownload.status, 200);
        await recoveredDownload.arrayBuffer();
        await noExportFiles();
        console.log("PASS: verified retry, silent export, legacy download, integrity rejection, probe cancellation, and cleanup.");
    } else {
        const qualities = new Map();
        for (const preset of ["balanced", "compact", undefined]) {
            const label = preset ?? "omitted-header";
            let response;
            if (preset === undefined) {
                response = await request("/__taa/export", "POST", config);
            } else {
                const path = await make(jobs, config, preset);
                const job = await waitFor(path, (value) => value.state === "completed", label);
                assert.equal(job.frames, 96);
                assert.equal(job.total, 96);
                response = await request(path + "/download");
            }
            assert.equal(response.status, 200);
            assert.equal(response.headers.get("content-type"), "video/mp4");
            const video = Buffer.from(await response.arrayBuffer());
            await writeFile(join(output, label + ".mp4"), video);
            const crf = /\bcrf=(\d+(?:\.\d+)?)/.exec(video.toString("latin1"));
            assert(crf, label + " has no x264 CRF metadata");
            qualities.set(label, Number(crf[1]));
            console.log(label + " encoder CRF " + crf[1]);
            await noExportFiles();
        }
        assert.equal(qualities.get("compact"), 28);
        assert.equal(qualities.get("balanced"), qualities.get("omitted-header"));
        console.log("PASS: actual frame counts, duplicate rejection, FFmpeg preflight failure and retry, active cancellation and retry, download, and temporary cleanup.");
    }
} catch (error) {
    await writeFile(join(output, "export-lifecycle.log"), logs);
    throw error;
} finally {
    // Keep failed-run files for diagnosis. The successful path has no job directories.
    const exited = once(server, "exit");
    if (server.exitCode === null) {
        server.kill();
        await exited;
    }
    if (!(await readdir(scratch)).some((name) => name.startsWith("taa-export-"))) {
        await rm(sandbox, { recursive: true, force: true });
    }
}
