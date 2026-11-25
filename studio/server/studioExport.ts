import { execFile } from "node:child_process";
import { createReadStream } from "node:fs";
import { mkdtemp, rm, rmdir, stat, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { Plugin } from "vite";
import { validateImportedConfig } from "../src/utils/importProject";

const root = fileURLToPath(new URL("../../", import.meta.url));
const run = promisify(execFile);

export default function studioExport(): Plugin {
    let rendering = false;
    const fail = (response: ServerResponse, status: number, error: string) => {
        response.writeHead(status, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ error }));
    };

    const exportVideo = async (request: IncomingMessage, response: ServerResponse) => {
        const host = request.headers.host ?? "";
        if (!/^127\.0\.0\.1:\d+$/.test(host) || request.headers.origin !== `http://${host}` ||
            request.headers["sec-fetch-site"] === "cross-site") {
            fail(response, 403, "Open Studio at its local 127.0.0.1 address.");
            return;
        }
        if (!request.headers["content-type"]?.startsWith("application/json")) {
            fail(response, 415, "Expected a Studio project.");
            return;
        }
        if (rendering) {
            fail(response, 409, "Studio is already rendering a video.");
            return;
        }
        rendering = true;
        let directory: string | undefined;
        try {
            const chunks: Buffer[] = [];
            let size = 0;
            for await (const chunk of request) {
                const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
                size += bytes.length;
                if (size > 64 * 1024 * 1024) {
                    fail(response, 413, "This project exceeds the 64 MB export limit.");
                    return;
                }
                chunks.push(bytes);
            }
            let config: unknown;
            try {
                config = JSON.parse(Buffer.concat(chunks).toString("utf8"));
                validateImportedConfig(config);
                const { width, height, fps } = config.settings;
                if (width % 2 || height % 2 || fps > 120 || width * height > 7680 * 4320) {
                    throw new Error("MP4 export requires even dimensions, up to 8K and 120 FPS.");
                }
            } catch (error) {
                fail(response, 400, error instanceof Error ? error.message : "Invalid project configuration.");
                return;
            }

            directory = await mkdtemp(join(tmpdir(), "taa-export-"));
            const props = join(directory, "props.json");
            const output = join(directory, "video.mp4");
            await writeFile(props, JSON.stringify({ config, preserveSceneTiming: true }), "utf8");
            await run(process.execPath, [
                join(root, "node_modules", "@remotion", "cli", "remotion-cli.js"),
                "render", join(root, "src", "index.ts"), "DynamicVideo", output,
                `--props=${props}`, "--codec=h264", "--concurrency=1", "--log=error",
            ], { cwd: root, windowsHide: true, timeout: 20 * 60 * 1000, maxBuffer: 4 * 1024 * 1024 });

            response.writeHead(200, {
                "Content-Type": "video/mp4",
                "Content-Length": (await stat(output)).size,
                "Cache-Control": "no-store",
            });
            await pipeline(createReadStream(output), response);
        } catch (error) {
            console.error("[TAA Studio export]", error);
            if (!response.headersSent && !response.destroyed) {
                fail(response, 500, "Remotion could not finish the export. See the Studio terminal for details.");
            }
        } finally {
            rendering = false;
            if (directory) {
                await rm(join(directory, "props.json"), { force: true }).catch(console.error);
                await rm(join(directory, "video.mp4"), { force: true }).catch(console.error);
                await rmdir(directory).catch(console.error);
            }
        }
    };

    return {
        name: "taa-local-mp4-export",
        configureServer(server) {
            server.middlewares.use((request, response, next) => {
                if (request.url !== "/__taa/export" || request.method !== "POST") return next();
                void exportVideo(request, response);
            });
        },
    };
}
