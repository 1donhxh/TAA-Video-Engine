import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { openBrowser } from "@remotion/renderer";

assert(process.env.TAA_REMOTION_BINARIES_DIR, "Set TAA_REMOTION_BINARIES_DIR to compatible media tools.");
const output = resolve("out/mixed-media-acceptance");
const fixture = JSON.parse(await readFile(join(output, "mixed-media-project.json"), "utf8"));
const scratch = await mkdtemp(join(output, "studio-production-"));
const listener = createServer().listen(0, "127.0.0.1");
await once(listener, "listening");
const { port } = listener.address();
await new Promise((done) => listener.close(done));
const base = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--config",
    "studio/vite.config.ts", "--port", String(port)], {
    env: { ...process.env, TMP: scratch, TEMP: scratch, TMPDIR: scratch },
    stdio: ["ignore", "pipe", "pipe"],
});
const exited = once(server, "exit");
let logs = "";
for (const stream of [server.stdout, server.stderr]) {
    stream.setEncoding("utf8").on("data", (data) => { logs += data; });
}
async function until(read, matches, label, timeout = 180_000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        if (server.exitCode !== null) throw Error("Vite exited while waiting for " + label);
        const value = await read();
        if (matches(value)) return value;
        await delay(250);
    }
    throw Error("Timed out waiting for " + label);
}
const request = (path, options) => fetch(base + path, { signal: AbortSignal.timeout(30_000), ...options });

try {
    await until(() => request("/").catch((error) => {
        if (["EACCES", "EPERM"].includes(error.cause?.code)) throw error;
        return null;
    }), (response) => response?.ok, "Vite", 30_000);
    const start = await request("/__taa/export/production", {
        method: "POST", body: JSON.stringify(fixture),
        headers: { Origin: base, "Content-Type": "application/json", "x-taa-production-profile": "draft" },
    });
    assert.equal(start.status, 202, await start.clone().text());
    const jobPath = "/__taa/export/jobs/" + (await start.json()).id;
    async function status() {
        const response = await request(jobPath);
        assert.equal(response.status, 200);
        const job = await response.json();
        assert.notEqual(job.state, "failed", job.error);
        return job;
    }
    const completed = await until(status, (job) => job.state === "completed", "quality report");
    assert(completed.productionQuality.checks.length > 0);
    assert(completed.productionQuality.checks.every((check) => check.passed));
    const download = await request(jobPath + "/download");
    assert.equal(download.status, 200);
    assert.equal((await download.arrayBuffer()).byteLength, completed.verification.sizeBytes);
    await until(() => readdir(scratch), (files) => !files.some((name) => name.startsWith("taa-export-")),
        "production workspace cleanup", 15_000);
    const unavailable = await request(jobPath + "/download");
    assert.equal(unavailable.status, 409);
    assert.deepEqual((await status()).productionQuality, completed.productionQuality);
    console.log("PASS: production workspace cleaned after download and quality report retained.");

    const browser = await openBrowser("chrome");
    try {
        const page = await browser.newPage({
            context: () => null, logLevel: "error", indent: false, pageIndex: 0, onBrowserLog: null, onLog: () => {},
        });
        await page.goto({ url: base, timeout: 30_000 });
        await page.evaluate(async (config) => {
            async function wait(find, label, timeout = 15_000) {
                const deadline = Date.now() + timeout;
                while (Date.now() < deadline) {
                    const value = find();
                    if (value) return value;
                    await new Promise((resolve) => setTimeout(resolve, 200));
                }
                throw Error("Missing " + label + ": " + document.body.innerText.slice(-1000));
            }
            await wait(() => document.querySelector(".dashboard"), "dashboard");
            const { useProjectStore } = await import("/src/store/projectStore.ts");
            const store = useProjectStore.getState();
            const id = store.addProject({ name: config.title });
            store.updateProjectConfig(id, { ...config, settings: { ...config.settings, height: config.settings.width } });
            store.openProject(id);
            const button = (text) => [...document.querySelectorAll("button")].find((node) => node.textContent.trim() === text);
            (await wait(() => button("Production profiles"), "production profiles button")).click();
            (await wait(() => document.querySelector('input[value="draft"]'), "draft profile")).click();
            button("Start Python export").click();
            const details = await wait(() => document.querySelector('[aria-label="MP4 export"] details'), "quality report", 180_000);
            details.querySelector("summary").click();
            await wait(() => [...details.querySelectorAll("li")].some((item) =>
                item.textContent.includes("Failed") && item.textContent.includes("Aspect ratio")), "failed aspect-ratio check");
            await wait(() => button("Retry draft"), "failed export retry control");
        }, fixture);
    } finally {
        await browser.close({ silent: true });
    }
    await until(() => readdir(scratch), (files) => !files.some((name) => name.startsWith("taa-export-")),
        "failed production workspace cleanup", 15_000);
    console.log("PASS: real Python aspect-ratio failure appeared in the Studio toolbar and its workspace was cleaned.");
} catch (error) {
    await writeFile(join(output, "studio-production-acceptance.log"), logs);
    throw error;
} finally {
    if (server.exitCode === null && server.signalCode === null) server.kill();
    await exited;
    if (!(await readdir(scratch)).some((name) => name.startsWith("taa-export-"))) {
        await rm(scratch, { recursive: true, force: true });
    }
}
