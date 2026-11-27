import assert from "node:assert/strict";
import { openBrowser } from "@remotion/renderer";
import { createServer } from "vite";

const server = await createServer({
    configFile: "studio/vite.config.ts",
    server: { host: "127.0.0.1", strictPort: false },
});
let browser;
try {
    await server.listen();
    browser = await openBrowser("chrome", {
        browserExecutable: process.env.TAA_SMOKE_BROWSER || null,
    });
    const page = await browser.newPage({
        context: () => null, logLevel: "error", indent: false,
        pageIndex: 0, onBrowserLog: null, onLog: () => {},
    });
    await page.goto({ url: server.resolvedUrls.local[0], timeout: 30_000 });
    const result = await page.evaluate(async () => {
        async function waitFor(find, description) {
            const deadline = Date.now() + 20_000;
            while (Date.now() < deadline) {
                const element = find();
                if (element) return element;
                await new Promise((resolve) => setTimeout(resolve, 100));
            }
            throw new Error("Timed out waiting for " + description + "\n" + document.body.innerText.slice(-800));
        }
        function button(label, root = document) {
            return [...root.querySelectorAll("button")].find((item) =>
                item.textContent.trim() === label && !item.disabled);
        }
        (await waitFor(() => button("Create your first project"), "empty dashboard")).click();
        const input = await waitFor(() => document.querySelector("dialog input[type=text]"), "project name");
        input.focus();
        document.execCommand("insertText", false, "Browser smoke project");
        (await waitFor(() => button("Create Project"), "enabled Create Project button")).click();
        (await waitFor(() => button("Open"), "new project card")).click();
        const quality = await waitFor(() => document.querySelector('select[aria-label="Export quality"]'), "export quality");
        const initialQuality = quality.value;
        (await waitFor(() => button("Elements"), "element library tab")).click();
        for (const name of ["Arrow", "Smartphone", "Triangle", "Star", "Monitor", "Tablet", "Game Controller", "Headphones", "Smartwatch", "Air Conditioner", "Battery", "Wi-Fi Router", "Television", "Banknote", "Coin", "Wallet", "Bank", "Lightbulb", "Laptop"]) {
            (await waitFor(() => document.querySelector(`button[aria-label="Add ${name}"]`), name)).click();
            await waitFor(() => document.querySelector(".element-library-status")?.textContent.includes("Added " + name), name + " insertion");
        }
        for (const [label, value] of [["X (%)", 34], ["Width (px)", 200], ["Rotation", 25],
            ["Layer order", 12], ["Start frame", 2]]) {
            const field = [...document.querySelectorAll(".number-field")].find((item) =>
                item.textContent.trim().startsWith(label)).querySelector("input");
            field.focus();
            field.select();
            document.execCommand("insertText", false, String(value));
            field.blur();
        }
        const { saveProjects } = await import("/src/store/projectPersistence.ts");
        const { openProjectDatabase, loadProjectSnapshot } = await import("/src/store/projectDatabase.ts");
        await saveProjects();
        const database = await openProjectDatabase();
        let props;
        try {
            const snapshot = await loadProjectSnapshot(database);
            props = snapshot.projects[0].config.scenes.flatMap((scene) => scene.elements);
        } finally {
            database.close();
        }
        for (const id of ["arrow", "phone", "triangle", "star", "monitor", "tablet", "controller", "headphones", "smartwatch", "air-conditioner", "battery", "router", "television", "banknote", "coin", "wallet", "bank", "lightbulb", "laptop"]) {
            const prop = props.find((item) => item.shape === id);
            await waitFor(() => document.querySelector(`[data-scene-element="${prop.id}"] svg path`), id + " preview");
        }
        const laptop = props.find((item) => item.shape === "laptop");
        const savedValues = [laptop.position.x, laptop.width, laptop.transform?.rotation, laptop.zIndex, laptop.start];
        const options = [...quality.options].map((option) => option.value);
        quality.value = "compact";
        quality.dispatchEvent(new Event("change", { bubbles: true }));
        (await waitFor(() => button("Production profiles"), "production profiles button")).click();
        const dialog = await waitFor(() => document.querySelector("dialog[open]"), "profile dialog");
        await waitFor(() => dialog.querySelector('input[value="draft"]:enabled'), "live Python profiles");
        dialog.querySelector('input[value="draft"]').click();
        await waitFor(() => button("Start Python export", dialog), "enabled Python export button");
        const profile = dialog.querySelector("input:checked")?.value;
        button("Close", dialog).click();
        await waitFor(() => !document.querySelector("dialog[open]"), "dialog dismissal");
        return { initialQuality, options, selectedQuality: quality.value, profile, savedValues, exportEnabled: !!button("Export MP4") };
    });
    assert.deepEqual(result, {
        initialQuality: "balanced", options: ["compact", "balanced", "high"],
        selectedQuality: "compact", profile: "draft", savedValues: [34, 200, 25, 12, 2], exportEnabled: true,
    });
    console.log("PASS: inserted and previewed vector props, persisted inspector edits, selected export quality and loaded Python profiles.");
} finally {
    try {
        if (browser) await browser.close({ silent: true });
    } finally {
        await server.close();
    }
}
