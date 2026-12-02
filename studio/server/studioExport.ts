import { execFile, fork, spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { Plugin } from "vite";
import { AUDIO } from "../../src/config/audio";
import {
    EXPORT_REQUEST_LIMIT_BYTES,
    EXPORT_REQUEST_LIMIT_MIB,
} from "../../src/config/exportLimits";
import { calculateTimeline } from "../../src/engine/calculateTimeline";
import type { DynamicVideoConfig } from "../../src/types/scene";
import { validateImportedConfig } from "../src/utils/importProject";
import { defaultExportPreset, exportIsActive, exportPresetHeader, exportPresets, isExportPreset, productionProfileHeader,
    type ExportPreset, type ExportStatus, type ProductionQualityReport } from "../src/types/exportJob";
import { ExportVerificationError, probeStudioExport } from "./probeStudioExport";
import { handleStudioVideoValidation, isVideoValidationActive } from "./studioVideoValidation";
import { validateStudioVideo, StudioVideoValidationError } from "./validateStudioVideo";
import { VIDEO_BRIDGE_MS } from "../../src/config/mediaAssets";

const root = fileURLToPath(new URL("../../", import.meta.url));
const run = promisify(execFile);
const windows = process.platform === "win32";
const require = createRequire(import.meta.url);

type Job = ExportStatus & {
    config: string;
    expected: Parameters<typeof probeStudioExport>[2];
    directory?: string;
    child?: ChildProcess;
    probe?: AbortController;
    cancelled?: boolean;
    timedOut?: boolean;
    expiry?: ReturnType<typeof setTimeout>;
    downloads: number;
    done?: Promise<void>;
};

function fail(response: ServerResponse, status: number, error: string) {
    respond(response, status, { error });
}

function respond(response: ServerResponse, status: number, body: object) {
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end(JSON.stringify(body));
}

function snapshot({ id, preset, productionProfile, productionQuality, state, frames, total, error, cancelling, verification }: Job): ExportStatus {
    return { id, preset, productionProfile, productionQuality, state, frames, total, error, cancelling, verification };
}

async function readProductionQuality(directory: string): Promise<ProductionQualityReport | undefined> {
    try {
        return JSON.parse(await readFile(join(directory, "quality.json"), "utf8"));
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
            console.error("[Studio export] Python quality report unavailable", error);
        }
        return undefined;
    }
}

async function productionCatalog() {
    const { stdout } = await run("python", [join(root, "scripts", "pipeline", "export_profiles.py")], {
        cwd: root, timeout: 5000, maxBuffer: 32 * 1024, windowsHide: true,
    });
    const catalog: { profiles: { name: string; scale: number; concurrency: number }[] } = JSON.parse(stdout);
    return catalog;
}

function expectedMedia(config: DynamicVideoConfig): Job["expected"] {
    const { width, height, fps, audio } = config.settings;
    const timeline = calculateTimeline(config);
    const narration = { ...AUDIO.narration, ...audio?.narration };
    const music = { ...AUDIO.music, ...audio?.music };
    const effects = { ...AUDIO.soundEffects, ...audio?.soundEffects };
    const audioRequired = Boolean(music.enabled && music.src && music.volume > 0) ||
        timeline.some(({ scene, durationInFrames }) =>
            (narration.enabled && narration.volume > 0 && Boolean(scene.recordedNarration?.src)) ||
            (effects.enabled && scene.soundEffects?.some((effect) =>
                (effect.volume ?? effects.volume) > 0 &&
                Math.max(0, Math.round(effect.start ?? 0)) < durationInFrames)));
    return { width, height, fps, frames: timeline.at(-1)?.endFrame ?? 0, audioRequired };
}

function terminate(child?: ChildProcess): Promise<unknown> {
    if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
    if (windows) {
        return run(join(process.env.SystemRoot ?? "C:\\Windows", "System32", "taskkill.exe"),
            ["/pid", String(child.pid), "/t", "/f"], { windowsHide: true, timeout: 10_000 });
    }
    try {
        process.kill(-child.pid, "SIGKILL");
        return Promise.resolve();
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ESRCH") return Promise.resolve();
        return Promise.reject(error);
    }
}

function stopRenderer(child?: ChildProcess) {
    if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
        const forced = setTimeout(() => { void terminate(child).catch(reject); }, 3000);
        child.once("close", () => {
            clearTimeout(forced);
            resolve();
        });
        if (child.connected) child.send("cancel", (error) => { if (error) console.error("[Studio export] Cancellation IPC", error); });
    });
}

async function mediaDirectory() {
    const override = process.env.TAA_REMOTION_BINARIES_DIR;
    if (override && !isAbsolute(override)) {
        throw new Error("Set TAA_REMOTION_BINARIES_DIR to an absolute directory, then restart Studio.");
    }
    let directory: string;
    try {
        const renderer = dirname(require.resolve("@remotion/renderer/package.json"));
        directory = override ?? require(join(renderer, "dist/compositor/get-executable-path.js"))
            .getExecutableDir(false, "error");
    } catch {
        throw new Error("Remotion's bundled tools could not be located. Reinstall project dependencies or configure TAA_REMOTION_BINARIES_DIR, then restart Studio.");
    }
    for (const name of ["ffmpeg", "ffprobe"]) {
        try {
            const executable = join(directory, name + (windows ? ".exe" : ""));
            const { stdout } = await run(executable, ["-version"], { timeout: 5000, windowsHide: true });
            if (!stdout.startsWith(name + " version ")) throw new Error("Unexpected version response.");
        } catch (error) {
            console.error("[Studio export] " + name + " preflight", error);
            throw new Error(name + " is missing, invalid, or crashed in " +
                (override ? "TAA_REMOTION_BINARIES_DIR" : "Remotion's bundled tools") +
                ". Configure compatible FFmpeg and FFprobe binaries and restart Studio. See the Studio terminal for details.");
        }
    }
    return directory;
}

function render(job: Job, directory: string, binaries: string) {
    return new Promise<void>((resolve, reject) => {
        const { crf } = exportPresets[job.preset];
        const options = {
            cwd: root, windowsHide: true, detached: !windows,
            env: { ...process.env, TMP: directory, TEMP: directory, TMPDIR: directory },
        };
        const child = job.productionProfile ? spawn("python", [
            "-u", join(root, "scripts", "studio_production.py"), directory, job.productionProfile,
        ], {
            ...options,
            env: { ...options.env, TAA_REMOTION_BINARIES_DIR: binaries, PYTHONDONTWRITEBYTECODE: "1" },
            stdio: ["ignore", "pipe", "pipe"],
        }) : fork(join(root, "studio", "server", "renderWorker.cjs"), [
            "render", join(root, "src", "index.ts"), "DynamicVideo", join(directory, "video.mp4"),
            "--props=" + join(directory, "props.json"), "--codec=h264", "--concurrency=1",
            "--log=info", "--disallow-parallel-encoding", "--binaries-directory=" + binaries,
            ...(crf === null ? [] : ["--crf=" + crf]),
        ], {
            ...options,
            stdio: ["ignore", "pipe", "pipe", "ipc"],
        });
        job.child = child;
        let tail = "";
        let partial = "";
        child.stdout?.setEncoding("utf8").on("data", (chunk: string) => {
            const lines = (partial + chunk).split(/[\r\n]+/);
            partial = lines.pop()?.slice(-1024) ?? "";
            for (const line of lines) {
                const rendered = /^Rendered (\d+)\/(\d+)/.exec(line);
                if (rendered) {
                    job.frames = Number(rendered[1]);
                    job.total = Number(rendered[2]);
                    job.state = job.frames === job.total ? "encoding" : "rendering";
                } else if (/^Encoded \d+\/\d+/.test(line)) {
                    job.state = "encoding";
                }
            }
            tail = (tail + chunk).slice(-8000);
        });
        child.stderr?.setEncoding("utf8").on("data", (chunk: string) => { tail = (tail + chunk).slice(-8000); });
        child.once("error", reject);
        child.once("close", (code, signal) => {
            job.child = undefined;
            if (code === 0) resolve();
            else {
                console.error("[Studio export] Renderer stopped", { code, signal, output: tail });
                const mediaFailure = /ffmpeg|ffprobe|EPIPE|3221225477/i.test(tail);
                reject(new Error(mediaFailure
                    ? "The media encoder or probe failed. Check the Studio terminal and configure compatible binaries with TAA_REMOTION_BINARIES_DIR if needed."
                    : job.productionProfile
                        ? "Python production could not finish. Check the Studio terminal for validation or render details."
                        : "Remotion could not finish the video. Check the Studio terminal for the renderer error, then retry."));
            }
        });
    });
}

export default function studioExport(): Plugin {
    let current: Job | undefined;
    let checkingProjectVideos = false;

    async function cleanup(job: Job) {
        if (job.directory) {
            await rm(job.directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
            job.directory = undefined;
        }
    }

    async function execute(job: Job) {
        let deadline: ReturnType<typeof setTimeout> | undefined;
        let result: ExportStatus["state"] = "failed";
        try {
            job.state = "preparing";
            const binaries = await mediaDirectory();
            if (job.cancelled) return;
            const directory = await mkdtemp(join(tmpdir(), "taa-export-"));
            job.directory = directory;
            await writeFile(join(directory, job.productionProfile ? "project.json" : "props.json"), job.config, "utf8");
            if (job.cancelled) return;
            deadline = setTimeout(() => {
                job.timedOut = true;
                job.probe?.abort();
                void stopRenderer(job.child).catch(console.error);
            }, 20 * 60 * 1000);
            try {
                await render(job, directory, binaries);
            } finally {
                if (job.productionProfile && !job.cancelled && !job.timedOut) {
                    job.productionQuality = await readProductionQuality(directory);
                }
            }
            if (job.cancelled || job.timedOut) return;
            job.state = "verifying";
            job.probe = new AbortController();
            job.verification = await probeStudioExport(join(binaries, windows ? "ffprobe.exe" : "ffprobe"),
                join(directory, "video.mp4"), job.expected, job.probe.signal);
            result = "completed";
        } catch (error) {
            if (!job.cancelled && !job.timedOut) {
                job.error = error instanceof Error ? error.message : "Studio export failed.";
                if (error instanceof ExportVerificationError) job.verification = error.verification;
            }
        } finally {
            clearTimeout(deadline);
            job.probe = undefined;
            if (job.cancelled) result = "cancelled";
            if (job.timedOut) {
                result = "failed";
                job.error = "Export exceeded 20 minutes. Try a shorter project and retry.";
            }
            if (result !== "completed") {
                try {
                    await cleanup(job);
                } catch (error) {
                    console.error("[Studio export] Temporary file cleanup failed", error);
                    job.error = "Studio could not remove its temporary export directory. See the Studio terminal.";
                    result = "failed";
                }
            } else {
                job.expiry = setTimeout(() => {
                    if (!job.downloads) void cleanup(job).catch(console.error);
                }, 10 * 60 * 1000);
                job.expiry.unref();
            }
            job.state = result;
            job.cancelling = false;
        }
    }

    function start(config: string, preset: ExportPreset, expected: Job["expected"], productionProfile?: string) {
        const job: Job = { id: randomUUID(), state: "queued", config, preset, expected, productionProfile, downloads: 0 };
        current = job;
        job.done = new Promise<void>((resolve) => setImmediate(resolve)).then(() => execute(job));
        return job;
    }

    async function cancel(job: Job) {
        if (!exportIsActive(job) || job.cancelled) return;
        job.cancelled = true;
        job.cancelling = true;
        job.probe?.abort();
        try {
            await stopRenderer(job.child);
        } catch (error) {
            console.error("[Studio export] Process cancellation", error);
            // Keep the slot until Python exits if the OS denies tree termination.
            // Releasing it earlier could overlap renders.
            if (job.productionProfile) return;
            if (job.child) {
                job.cancelled = false;
                job.cancelling = false;
                throw new Error("Studio could not stop the renderer. Check the Studio terminal and try cancelling again.");
            }
        }
    }

    async function download(job: Job, response: ServerResponse) {
        if (job.state !== "completed" || !job.directory) {
            fail(response, 409, "The export file is unavailable. Start a new export.");
            return;
        }
        job.downloads++;
        clearTimeout(job.expiry);
        try {
            const file = join(job.directory, "video.mp4");
            response.writeHead(200, {
                "Content-Type": "video/mp4", "Content-Length": (await stat(file)).size,
                "Cache-Control": "no-store",
            });
            await pipeline(createReadStream(file), response);
        } finally {
            if (--job.downloads === 0) await cleanup(job).catch(console.error);
        }
    }

    async function handle(request: IncomingMessage, response: ServerResponse, path: string) {
        const host = request.headers.host ?? "";
        const origin = request.headers.origin;
        if (!/^127\.0\.0\.1:\d+$/.test(host) || request.headers["sec-fetch-site"] === "cross-site" ||
            (request.method !== "GET" ? origin !== "http://" + host : origin && origin !== "http://" + host)) {
            fail(response, 403, "Open Studio at its local 127.0.0.1 address.");
            return;
        }
        if (path === "/__taa/export/profiles") {
            if (request.method !== "GET") {
                fail(response, 405, "Production profiles are read-only.");
                return;
            }
            try {
                respond(response, 200, await productionCatalog());
            } catch (error) {
                console.error("[Studio export] Production profiles unavailable", error);
                fail(response, 503, "Python production profiles are unavailable. Check that python is on PATH and see the Studio terminal.");
            }
            return;
        }
        const production = path === "/__taa/export/production";
        if (request.method === "POST" && (path === "/__taa/export" || path === "/__taa/export/jobs" || production)) {
            if (checkingProjectVideos || exportIsActive(current) || current?.downloads || isVideoValidationActive()) {
                request.resume();
                fail(response, 409, "Studio already has an active export. Wait for it or cancel it before exporting again.");
                return;
            }
            if (!request.headers["content-type"]?.startsWith("application/json")) {
                fail(response, 415, "Expected a Studio project.");
                return;
            }
            const preset = production ? defaultExportPreset : request.headers[exportPresetHeader] ?? defaultExportPreset;
            if (!isExportPreset(preset)) {
                request.resume();
                fail(response, 400, "Unknown export quality preset. Choose Compact, Balanced, or High Quality.");
                return;
            }
            const chunks: Buffer[] = [];
            let size = 0;
            for await (const chunk of request) {
                const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
                size += bytes.length;
                if (size > EXPORT_REQUEST_LIMIT_BYTES) {
                    fail(response, 413, `This project exceeds the ${EXPORT_REQUEST_LIMIT_MIB} MiB export limit.`);
                    return;
                }
                chunks.push(bytes);
            }
            let config: unknown;
            try {
                config = JSON.parse(Buffer.concat(chunks).toString("utf8"));
                validateImportedConfig(config);
                const { width, height, fps } = config.settings;
                if (fps > 120 || width * height > 7680 * 4320) {
                    throw new Error("MP4 export supports up to 8K and 120 FPS.");
                }
            } catch (error) {
                fail(response, 400, error instanceof Error ? error.message : "Invalid project configuration.");
                return;
            }
            const expected = expectedMedia(config);
            let profile: string | undefined;
            if (production) {
                const requested = request.headers[productionProfileHeader];
                const selected = (await productionCatalog()).profiles.find((entry) => entry.name === requested);
                if (!selected || selected.concurrency !== 1 || !Number.isFinite(selected.scale) || selected.scale <= 0) {
                    fail(response, 400, "Choose a supported single-render Python production profile.");
                    return;
                }
                expected.width *= selected.scale;
                expected.height *= selected.scale;
                if (expected.width % 2 !== 0 || expected.height % 2 !== 0 || expected.width * expected.height > 7680 * 4320) {
                    fail(response, 400, "The production profile requires even output dimensions up to 8K.");
                    return;
                }
                profile = selected.name;
            }
            if (checkingProjectVideos || exportIsActive(current) || current?.downloads || isVideoValidationActive()) {
                fail(response, 409, "Studio already has an active export.");
                return;
            }
            const previous = current;
            if (config.assets?.some((asset) => asset.type === "video")) {
                checkingProjectVideos = true;
                const disconnect = new AbortController();
                const stop = () => disconnect.abort();
                response.once("close", stop);
                const signal = AbortSignal.any([disconnect.signal, AbortSignal.timeout(VIDEO_BRIDGE_MS)]);
                try {
                    for (const asset of config.assets) {
                        if (asset.type !== "video") continue;
                        const payload = asset.src.slice(asset.src.indexOf(",") + 1);
                        const media = Buffer.from(payload, "base64");
                        if (media.toString("base64") !== payload) throw new Error("Invalid video encoding.");
                        const result = await validateStudioVideo(media, asset.mimeType, signal);
                        if (result.width !== asset.width || result.height !== asset.height ||
                            Math.abs(result.durationInSeconds - asset.durationInSeconds) > 0.001) {
                            throw new Error("Video asset metadata differs from decoded media.");
                        }
                    }
                    if (response.destroyed) return;
                } catch (error) {
                    if (!response.destroyed) fail(response, error instanceof StudioVideoValidationError ? error.status : 400,
                        error instanceof Error ? error.message : "Invalid project video.");
                    return;
                } finally {
                    response.removeListener("close", stop);
                    checkingProjectVideos = false;
                }
            }
            const input = production ? { ...config, preserveSceneTiming: true } : { config, preserveSceneTiming: true };
            const job = start(JSON.stringify(input), preset, expected, profile);
            if (previous) {
                clearTimeout(previous.expiry);
                void cleanup(previous).catch(console.error);
            }
            if (path.endsWith("/jobs") || production) {
                respond(response, 202, snapshot(job));
                return;
            }
            response.once("close", () => {
                if (!response.writableFinished) void cancel(job).catch(console.error);
            });
            await job.done;
            if (response.destroyed) {
                await cleanup(job);
                return;
            }
            if (job.state === "completed") await download(job, response);
            else fail(response, 500, job.error ?? "Export cancelled.");
            return;
        }
        const match = /^\/__taa\/export\/jobs\/([a-f0-9-]+)(?:\/(download|retry))?$/.exec(path);
        const job = current;
        if (!match || !job || match[1] !== job.id) {
            fail(response, 404, "This export job is unavailable. Start a new export.");
        } else if (!match[2] && request.method === "GET") {
            respond(response, 200, snapshot(job));
        } else if (!match[2] && request.method === "DELETE") {
            void cancel(job).catch((error: Error) => { job.error = error.message; });
            respond(response, 202, snapshot(job));
        } else if (match[2] === "retry" && request.method === "POST") {
            if (checkingProjectVideos || isVideoValidationActive()) {
                fail(response, 409, "Wait for video validation to finish.");
                return;
            }
            if (job.state !== "failed" && job.state !== "cancelled") {
                fail(response, 409, "Only a failed or cancelled export can be retried.");
                return;
            }
            if (job.directory) {
                fail(response, 409, "The previous export's temporary files could not be removed. See the Studio terminal.");
                return;
            }
            respond(response, 202, snapshot(start(job.config, job.preset, job.expected, job.productionProfile)));
        } else if (match[2] === "download" && request.method === "GET") {
            await download(job, response);
        } else {
            fail(response, 405, "Unsupported export request.");
        }
    }

    return {
        name: "taa-local-mp4-export",
        configureServer(server) {
            server.httpServer?.once("close", () => {
                if (!current) return;
                const job = current;
                clearTimeout(job.expiry);
                void cancel(job).then(() => job.done).then(() => cleanup(job)).catch(console.error);
            });
            server.middlewares.use((request, response, next) => {
                const path = request.url ?? "";
                if (path === "/__taa/media/validate-video") {
                    void handleStudioVideoValidation(
                        request,
                        response,
                        () => Boolean(checkingProjectVideos || exportIsActive(current) || current?.downloads)
                    ).catch((error: unknown) => {
                        console.error("[Studio video validation]", error);
                        if (!response.headersSent && !response.destroyed) {
                            fail(response, 503, "Video validation is unavailable.");
                        }
                    });
                    return;
                }
                if (path !== "/__taa/export" && path !== "/__taa/export/profiles" && path !== "/__taa/export/production" &&
                    !path.startsWith("/__taa/export/jobs")) return next();
                void handle(request, response, path).catch((error: unknown) => {
                    console.error("[Studio export]", error);
                    if (!response.headersSent && !response.destroyed) {
                        fail(response, 500, error instanceof Error ? error.message : "Studio export failed.");
                    }
                });
            });
        },
    };
}
