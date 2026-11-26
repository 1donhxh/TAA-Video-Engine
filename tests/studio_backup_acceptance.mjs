import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { openBrowser } from "@remotion/renderer";

// Use a fresh browser profile with two real tabs sharing one IndexedDB workspace.
const base = process.argv[2] ?? "http://127.0.0.1:5176";
const fixture = JSON.parse(await readFile(new URL("../out/mixed-media-acceptance/mixed-media-project.json", import.meta.url), "utf8"));
const ding = await readFile(new URL("../public/audio/sfx/ding.wav", import.meta.url));
fixture.scenes[1].soundEffects[0].src = `data:audio/wav;base64,${ding.toString("base64")}`;
fixture.scenes[0].narration = "T A A Studio check";
const browser = await openBrowser("chrome");

async function tab(pageIndex) {
    const page = await browser.newPage({
        context: () => null, logLevel: "error", indent: false, pageIndex, onBrowserLog: null, onLog: () => {},
    });
    await page.goto({ url: base, timeout: 30000 });
    await page.evaluate(async () => {
        const { useProjectStore } = await import("/src/store/projectStore.ts");
        const persistence = await import("/src/store/projectPersistence.ts");
        window.backupTest = {
            store: useProjectStore,
            ...persistence,
            async wait(check) {
                for (let attempt = 0; attempt < 150; attempt++) {
                    if (check()) return;
                    await new Promise((resolve) => setTimeout(resolve, 40));
                }
                throw Error("Timed out waiting for Studio.");
            },
        };
        await window.backupTest.wait(() => document.querySelector(".dashboard"));
    });
    return page;
}

try {
    const first = await tab(0);
    const result = await first.evaluate(async (json) => {
        const { importProjectFromJson } = await import("/src/utils/importProject.ts");
        const { store, wait, useProjectSaveStatus } = window.backupTest;
        const id = store.getState().importProject(importProjectFromJson(json));
        const existingId = store.getState().addProject({ name: "Existing project" });
        const existing = store.getState().projects.find((project) => project.id === existingId);
        await wait(() => useProjectSaveStatus.getState().status === "saved");

        let file;
        const click = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = async function () {
            file = await (await fetch(this.href)).text();
        };
        try {
            const card = [...document.querySelectorAll(".project-card")]
                .find((item) => item.querySelector("h3").textContent === JSON.parse(json).title);
            card.querySelector('button[aria-label="Download project backup"]').click();
            await wait(() => file);
        } finally {
            HTMLAnchorElement.prototype.click = click;
        }

        async function restore(contents, expectedText, submit) {
            document.querySelector(".dashboard-action:last-child").click();
            await wait(() => document.querySelector("dialog[open]"));
            const dialog = document.querySelector("dialog[open]");
            const files = new DataTransfer();
            files.items.add(new File([contents], "fixture.taa-backup.json", { type: "application/json" }));
            const input = dialog.querySelector("input[type=file]");
            input.files = files.files;
            input.dispatchEvent(new Event("change", { bubbles: true }));
            await wait(() => dialog.textContent.includes(expectedText));
            const button = dialog.querySelector(".studio-dialog-footer button:last-child");
            if (button.disabled === submit) throw Error("Unexpected Restore Backup button state.");
            (submit ? button : dialog.querySelector(".studio-dialog-footer button")).click();
            await wait(() => !document.querySelector("dialog[open]"));
        }

        await restore("{invalid", "invalid JSON", false);
        const invalidVersion = JSON.parse(file);
        invalidVersion.version = 999;
        await restore(JSON.stringify(invalidVersion), "version is unsupported", false);
        const invalidEffects = JSON.parse(file);
        invalidEffects.project.config.scenes[1].soundEffects = [null];
        await restore(JSON.stringify(invalidEffects), "invalid sound effects", false);
        const before = store.getState().projects.length;
        await restore(file, "Backup accepted", true);
        await restore(file, "Backup accepted", true);
        await wait(() => useProjectSaveStatus.getState().status === "saved");
        return { id, before, existing, projects: store.getState().projects, backup: JSON.parse(file) };
    }, JSON.stringify(fixture));
    assert.equal(result.before, 2);
    assert.equal(result.backup.version, 1);
    const normalize = ({ id, title, ...config }) => config;
    for (const project of result.projects.filter(({ name }) => name !== "Existing project")) {
        assert.deepEqual(normalize(project.config), normalize(fixture));
    }
    assert.equal(new Set(result.projects.map(({ id }) => id)).size, 4);
    assert(result.projects.some(({ name }) => name.endsWith("(Restored) 2")));

    const second = await tab(1);
    const edit = (page, name) => page.evaluate((id, name) => {
        const { store } = window.backupTest;
        if (store.getState().projects.length !== 4) throw Error("Saved projects did not hydrate.");
        store.getState().renameProject(id, name);
    }, result.id, name);
    await Promise.all([edit(first, "First tab edit"), edit(second, "Second tab edit")]);
    const states = await Promise.all([first, second].map((page) => page.evaluate(async () => {
        const { wait, useProjectSaveStatus } = window.backupTest;
        await wait(() => ["saved", "conflict"].includes(useProjectSaveStatus.getState().status));
        return useProjectSaveStatus.getState().status;
    })));
    assert.deepEqual([...states].sort(), ["conflict", "saved"]);

    const stale = [first, second][states.indexOf("conflict")];
    const recovery = await stale.evaluate(async () => {
        const { store, wait } = window.backupTest;
        await wait(() => document.querySelector('[aria-label="Project save conflict"] button'));
        document.querySelector('[aria-label="Project save conflict"] button').click();
        await wait(() => document.body.textContent.includes("Recovered this tab"));
        return store.getState().projects;
    });
    assert.equal(recovery.length, 5);
    const winner = states[0] === "saved" ? "First tab edit" : "Second tab edit";
    const loser = states[0] === "saved" ? "Second tab edit" : "First tab edit";
    assert.equal(recovery.find(({ id }) => id === result.id).name, winner);
    assert(recovery.some(({ name }) => name === `${loser} (Recovered)`));
    assert.deepEqual(recovery.find(({ id }) => id === result.existing.id), result.existing);
    const reloaded = await tab(2);
    assert.deepEqual(await reloaded.evaluate(() => window.backupTest.store.getState().projects), recovery);
    await writeFile(new URL("../out/mixed-media-acceptance/studio-project.taa-backup.json", import.meta.url),
        JSON.stringify(result.backup));
    console.log("PASS: mixed-media backup/restore, invalid JSON and version rejection, duplicate copies, concurrent saves, and durable recovery.");
} finally {
    await browser.close({ silent: true });
}
