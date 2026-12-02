import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { openBrowser } from "@remotion/renderer";
import { createServer } from "vite";

const server = await createServer({
    configFile: "studio/vite.config.ts",
    server: { host: "127.0.0.1", strictPort: false },
});
let browser;
try {
    await server.listen();
    browser = await openBrowser("chrome", { browserExecutable: process.env.TAA_SMOKE_BROWSER || null });
    const page = await browser.newPage({
        context: () => null, logLevel: "error", indent: false, pageIndex: 0, onBrowserLog: null, onLog: () => {},
    });
    await page.goto({ url: server.resolvedUrls.local[0], timeout: 30_000 });
    await page.evaluate(async () => {
        const { useProjectStore } = await import("/src/store/projectStore.ts");
        const id = useProjectStore.getState().addProject({ name: "Video acceptance" });
        useProjectStore.getState().openProject(id);
    });
    for (const [filename, valid] of [
        ["out/video-security/truncated-vp8.webm", false],
        ["out/video-acceptance/vp8.webm", true],
    ]) {
        const result = await page.evaluate(async (encoded) => {
            async function wait(find) {
                for (let i = 0; i < 400; i++) {
                    const match = find();
                    if (match) return match;
                    await new Promise((resolve) => setTimeout(resolve, 50));
                }
                throw Error("Video import did not settle: " + document.body.innerText.slice(-1000));
            }
            (await wait(() => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Media"))).click();
            const picker = await wait(() => document.querySelector('.media-library input[type="file"]'));
            picker.click = () => {};
            const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
            const transfer = new DataTransfer();
            transfer.items.add(new File([bytes], "test.webm", { type: "video/webm" }));
            document.querySelector(".media-import-button").click();
            picker.files = transfer.files;
            picker.dispatchEvent(new Event("change", { bubbles: true }));
            const status = await wait(() => {
                const value = document.querySelector('.media-library [role="status"]')?.textContent;
                return !document.querySelector(".media-import-button").disabled && value && value !== "Validating media..." && value;
            });
            const { useProjectStore } = await import("/src/store/projectStore.ts");
            const assets = useProjectStore.getState().projects.find((p) => p.name === "Video acceptance").config.assets ?? [];
            if (!assets.length) return { error: status };
            const thumbnail = await wait(() => document.querySelector(".media-thumbnail video")?.videoWidth);
            const add = await wait(() => [...document.querySelectorAll(".media-library button")].find(
                (button) => button.textContent.trim() === "Add to scene" && !button.disabled));
            add.click();
            const layer = await wait(() => useProjectStore.getState().projects.find((p) =>
                p.name === "Video acceptance").config.scenes[0].elements.find((element) => element.type === "video"));
            if (layer.assetId !== assets[0].id) throw Error("Video layer references the wrong asset.");
            await wait(() => document.querySelector(`[data-scene-element="${layer.id}"] video`)?.muted);
            const trimStart = await wait(() => [...document.querySelectorAll("label")].find((label) =>
                label.querySelector("span")?.textContent === "Source start (s)")?.querySelector("input"));
            trimStart.focus();
            trimStart.select();
            document.execCommand("insertText", false, "0.5");
            trimStart.blur();
            await wait(() => useProjectStore.getState().projects.find((p) =>
                p.name === "Video acceptance").config.scenes[0].elements.find(
                (element) => element.id === layer.id)?.sourceStart === 0.5);
            const { saveProjects } = await import("/src/store/projectPersistence.ts");
            await saveProjects();
            return { count: assets.length, thumbnail, width: assets[0].width, height: assets[0].height, status };
        }, (await readFile(filename)).toString("base64"));
        if (valid) {
            assert.equal(result.count, 1, JSON.stringify(result));
            assert.equal(result.thumbnail, 320);
            assert.match(result.status, /Imported/);
            assert.equal(result.width, 320);
            assert.equal(result.height, 240);
        } else {
            assert.match(result.error, /decod/i);
        }
    }
    await page.goto({ url: server.resolvedUrls.local[0], timeout: 30_000 });
    const reopened = await page.evaluate(async () => {
        const { useProjectStore } = await import("/src/store/projectStore.ts");
        for (let i = 0; i < 300; i++) {
            const asset = useProjectStore.getState().projects.find((p) => p.name === "Video acceptance")?.config.assets?.[0];
            if (asset) {
                const project = useProjectStore.getState().projects.find((p) => p.name === "Video acceptance");
                return [asset.name, asset.mimeType, asset.width, asset.height, project.config.scenes[0].elements[0].sourceStart];
            }
            await new Promise((resolve) => setTimeout(resolve, 50));
        }
        throw Error("Saved video project did not reopen.");
    });
    assert.deepEqual(reopened, ["test.webm", "video/webm", 320, 240, 0.5]);
    console.log("PASS: Media library rejected truncated video, imported and displayed the next video, and restored it from IndexedDB.");
    const backupResult = await page.evaluate(async () => {
        const { useProjectStore } = await import("/src/store/projectStore.ts");
        const { downloadProjectBackup, readProjectBackup, availableProjectCopy } =
            await import("/src/utils/projectBackup.ts");
        const project = useProjectStore.getState().projects.find((item) => item.name === "Video acceptance");
        const createUrl = URL.createObjectURL;
        const click = HTMLAnchorElement.prototype.click;
        let backup;
        try {
            URL.createObjectURL = (blob) => {
                backup = blob;
                return createUrl.call(URL, blob);
            };
            HTMLAnchorElement.prototype.click = () => {};
            downloadProjectBackup(project);
        } finally {
            URL.createObjectURL = createUrl;
            HTMLAnchorElement.prototype.click = click;
        }
        const restored = await readProjectBackup(new File([backup], "video.taa-backup.json"));
        const altered = JSON.parse(await backup.text());
        altered.project.config.assets[0].width += 2;
        let rejected = false;
        try {
            await readProjectBackup(new File([JSON.stringify(altered)], "altered.taa-backup.json"));
        } catch (error) {
            if (!/declared video properties/i.test(error.message)) throw error;
            rejected = true;
        }
        const recovered = availableProjectCopy(restored, [project], true);
        const asset = recovered.config.assets[0];
        const clip = recovered.config.scenes[0].elements[0];
        return [rejected, recovered.id !== project.id, clip.assetId === asset.id, clip.sourceStart,
            asset.src === project.config.assets[0].src];
    });
    assert.deepEqual(backupResult, [true, true, true, 0.5, true]);
    console.log("PASS: Backup and recovery copy preserve embedded video bytes, the asset reference and the clip trim.");

    const second = await browser.newPage({
        context: () => null, logLevel: "error", indent: false, pageIndex: 1, onBrowserLog: null, onLog: () => {},
    });
    await second.goto({ url: server.resolvedUrls.local[0], timeout: 30_000 });
    async function saveTrim(tab, trim) {
        return tab.evaluate(async (sourceStart) => {
            const { useProjectStore } = await import("/src/store/projectStore.ts");
            const { saveProjects, useProjectSaveStatus } = await import("/src/store/projectPersistence.ts");
            for (let i = 0; i < 300 && useProjectSaveStatus.getState().status !== "saved"; i++) {
                await new Promise((resolve) => setTimeout(resolve, 50));
            }
            const store = useProjectStore.getState();
            const project = store.projects.find((item) => item.name === "Video acceptance");
            if (!project) throw Error("The tab did not load the saved video project.");
            store.updateProjectConfig(project.id, {
                ...project.config,
                scenes: project.config.scenes.map((scene) => ({
                    ...scene,
                    elements: scene.elements.map((clip) => clip.type === "video" ? { ...clip, sourceStart } : clip),
                })),
            });
            await saveProjects();
            return useProjectSaveStatus.getState().status;
        }, trim);
    }
    assert.equal(await saveTrim(second, 0.75), "saved");
    assert.equal(await saveTrim(page, 1), "conflict");
    const durable = await page.evaluate(async () => {
        const { recoverConflictingProjects, useProjectSaveStatus } = await import("/src/store/projectPersistence.ts");
        const { loadProjectSnapshot, openProjectDatabase } = await import("/src/store/projectDatabase.ts");
        await recoverConflictingProjects();
        if (useProjectSaveStatus.getState().status !== "saved") {
            throw Error(useProjectSaveStatus.getState().message);
        }
        const database = await openProjectDatabase();
        try {
            const { projects } = await loadProjectSnapshot(database);
            return projects.map(({ id, config }) => {
                const asset = config.assets[0];
                const clip = config.scenes[0].elements[0];
                return { id, sourceStart: clip.sourceStart, referenceMatches: clip.assetId === asset.id, src: asset.src };
            }).sort((left, right) => left.sourceStart - right.sourceStart);
        } finally {
            database.close();
        }
    });
    assert.deepEqual(durable.map(({ sourceStart, referenceMatches }) => [sourceStart, referenceMatches]),
        [[0.75, true], [1, true]]);
    assert.notEqual(durable[0].id, durable[1].id);
    assert.equal(durable[0].src, durable[1].src);
    console.log("PASS: Two-tab conflict recovery saved both video trims and preserved their asset bytes and references.");
} finally {
    try { await browser?.close({ silent: true }); }
    finally { await server.close(); }
}
