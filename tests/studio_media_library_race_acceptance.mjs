
import assert from "node:assert/strict";
import { openBrowser } from "@remotion/renderer";

const base = process.argv[2] ?? "http://127.0.0.1:5173";
const browser = await openBrowser("chrome");

try {
    const page = await browser.newPage({
        context: () => null,
        logLevel: "error",
        indent: false,
        pageIndex: 0,
        onBrowserLog: null,
        onLog: () => {},
    });

    await page.goto({
        url: base,
        timeout: 30000,
    });

    const results = await page.evaluate(async () => {
        const { useProjectStore } = await import(
            "/src/store/projectStore.ts"
        );

        const { useSceneStore } = await import(
            "/src/store/sceneStore.ts"
        );

        const store = useProjectStore;
        const pending = new Map();
        const results = [];

        function assert(condition, message) {
            if (!condition) throw new Error(message);
        }

        async function wait(check, message) {
            for (let i = 0; i < 300; i++) {
                if (check()) return;

                await new Promise((resolve) =>
                    setTimeout(resolve, 25)
                );
            }

            throw new Error(
                message ?? "Timed out waiting for Studio."
            );
        }

        async function settle() {
            await new Promise((resolve) =>
                requestAnimationFrame(() =>
                    requestAnimationFrame(resolve)
                )
            );
        }

        function makeImage(color, name) {
            const canvas = document.createElement("canvas");

            canvas.width = 64;
            canvas.height = 48;

            const context = canvas.getContext("2d");

            context.fillStyle = color;
            context.fillRect(0, 0, 64, 48);

            const src = canvas.toDataURL("image/png");

            const bytes = Uint8Array.from(
                atob(src.split(",")[1]),
                (character) => character.charCodeAt(0)
            );

            return new File([bytes], name, {
                type: "image/png",
            });
        }

        const imageA = makeImage(
            "#ff0000",
            "library-race-a.png"
        );

        const imageB = makeImage(
            "#0000ff",
            "library-race-b.png"
        );

        const nativeRead =
            FileReader.prototype.readAsDataURL;

        const nativeClick =
            HTMLInputElement.prototype.click;

        // Prevent the native file picker from opening.
        // The real Media Library button still runs its
        // normal React event handler.
        HTMLInputElement.prototype.click = function () {
            if (
                this.type === "file" &&
                this.closest(".media-library")
            ) {
                return;
            }

            return nativeClick.call(this);
        };

        FileReader.prototype.readAsDataURL =
            function (file) {
                if (!file.name.startsWith("library-race-")) {
                    return nativeRead.call(this, file);
                }

                const reader = this;

                pending.set(file.name, {
                    release() {
                        nativeRead.call(reader, file);
                    },

                    fail() {
                        reader.dispatchEvent(
                            new ProgressEvent("error")
                        );
                    },
                });
            };

        function release(file, fail = false) {
            const request = pending.get(file.name);

            assert(
                request,
                `Missing request: ${file.name}`
            );

            pending.delete(file.name);

            if (fail) request.fail();
            else request.release();
        }

        function project(id) {
            return store.getState().projects.find(
                (item) => item.id === id
            );
        }

        function assets(id) {
            return project(id)?.config.assets ?? [];
        }

        function importButton() {
            return document.querySelector(
                ".media-import-button"
            );
        }

        function fileInput() {
            return document.querySelector(
                '.media-library input[type="file"]'
            );
        }

        async function openMediaPanel() {
            const tab = () =>
                [...document.querySelectorAll(
                    ".editor-sidebar-switcher button"
                )].find(
                    (button) =>
                        button.textContent.trim() === "Media"
                );

            await wait(
                () => tab(),
                "Media tab not found."
            );

            tab().click();

            await wait(
                () => importButton() && fileInput(),
                "Media Library did not open."
            );
        }

        async function openFixture(name) {
            store.getState().closeProject();

            await wait(() =>
                document.querySelector(".dashboard")
            );

            const id = store.getState().addProject({
                name,
            });

            const current = project(id);
            const first = current.config.scenes[0];

            const secondId = crypto.randomUUID();

            store.getState().updateProjectConfig(id, {
                ...current.config,
                assets: [],
                scenes: [
                    first,
                    {
                        ...structuredClone(first),
                        id: secondId,
                        name: "Media Race Scene Two",
                        elements: [],
                    },
                ],
            });

            store.getState().openProject(id);

            useSceneStore.getState().selectScene(
                id,
                first.id
            );

            await openMediaPanel();

            return {
                id,
                sceneId: first.id,
                secondId,
            };
        }

        function dispatchFile(file) {
            const input = fileInput();

            assert(input, "Media file input not found.");

            const transfer = new DataTransfer();

            transfer.items.add(file);

            input.files = transfer.files;

            input.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                })
            );
        }

        async function chooseFile(file) {
            const button = importButton();

            assert(button, "Import button not found.");

            assert(
                !button.disabled,
                "Import button is unexpectedly disabled."
            );

            // Capture the real pending import callback.
            button.click();

            dispatchFile(file);

            await wait(
                () => pending.has(file.name),
                `Import was not intercepted: ${file.name}`
            );

            await wait(
                () => importButton()?.disabled,
                "Import button was not disabled."
            );
        }

        async function waitForImport(id, count) {
            await wait(
                () => assets(id).length === count,
                `Expected ${count} imported assets.`
            );

            await wait(
                () => importButton() &&
                    !importButton().disabled,
                "Import did not finish."
            );
        }

        async function finishLateRequest() {
            await new Promise((resolve) =>
                setTimeout(resolve, 500)
            );

            await settle();
        }

        try {
            await wait(() =>
                document.querySelector(".dashboard")
            );

            // TEST 1: Overlapping selections are blocked.
            {
                const target = await openFixture(
                    "Media Race Test 1"
                );

                await chooseFile(imageA);

                assert(
                    importButton().disabled,
                    "Concurrent import is not blocked."
                );

                // Disabled button must not capture
                // another pending import callback.
                importButton().click();

                dispatchFile(imageB);

                await settle();

                assert(
                    !pending.has(imageB.name),
                    "Second import started unexpectedly."
                );

                release(imageA);

                await waitForImport(target.id, 1);

                assert(
                    assets(target.id)[0].name === imageA.name,
                    "Incorrect image was imported."
                );

                results.push(
                    "Concurrent imports blocked"
                );
            }

            // TEST 2: Switching projects during import.
            {
                const target = await openFixture(
                    "Media Race Test 2"
                );

                await chooseFile(imageA);

                store.getState().closeProject();

                await wait(() =>
                    document.querySelector(".dashboard")
                );

                const otherId =
                    store.getState().addProject({
                        name: "Unrelated Media Project",
                    });

                store.getState().openProject(otherId);

                await openMediaPanel();

                const before = JSON.stringify(
                    project(otherId).config
                );

                release(imageA);

                await finishLateRequest();

                assert(
                    assets(target.id).length === 0,
                    "Closed project received stale media."
                );

                assert(
                    JSON.stringify(project(otherId).config)
                        === before,
                    "Media leaked into another project."
                );

                results.push(
                    "Project switching protected"
                );
            }

            // TEST 3: Deleting a project during import.
            {
                const target = await openFixture(
                    "Media Race Test 3"
                );

                await chooseFile(imageA);

                store.getState().deleteProject(target.id);

                await wait(() =>
                    document.querySelector(".dashboard")
                );

                release(imageA);

                await finishLateRequest();

                assert(
                    !project(target.id),
                    "Deleted project was recreated."
                );

                results.push(
                    "Deleted project protected"
                );
            }

            // TEST 4: Scene switching must not cancel
            // project-level media imports.
            {
                const target = await openFixture(
                    "Media Race Test 4"
                );

                await chooseFile(imageA);

                useSceneStore.getState().selectScene(
                    target.id,
                    target.secondId
                );

                await wait(() =>
                    document.querySelector(
                        ".element-library-target"
                    )?.textContent.includes(
                        "Media Race Scene Two"
                    )
                );

                release(imageA);

                await waitForImport(target.id, 1);

                assert(
                    assets(target.id)[0].name === imageA.name,
                    "Scene switch lost imported media."
                );

                assert(
                    project(target.id).config.scenes
                        .find(
                            (scene) =>
                                scene.id === target.secondId
                        ).elements.length === 0,
                    "Import inserted an unintended element."
                );

                results.push(
                    "Scene switching preserves media import"
                );
            }

            // TEST 5: Preserve edits made while importing.
            {
                const target = await openFixture(
                    "Media Race Test 5"
                );

                await chooseFile(imageA);

                const latest = project(target.id);

                store.getState().updateProjectConfig(
                    target.id,
                    {
                        ...latest.config,
                        title: "Edited During Media Import",
                        scenes: latest.config.scenes.map(
                            (scene) =>
                                scene.id === target.sceneId
                                    ? {
                                        ...scene,
                                        name: "Edited Scene",
                                    }
                                    : scene
                        ),
                    }
                );

                release(imageA);

                await waitForImport(target.id, 1);

                assert(
                    project(target.id).name ===
                        "Edited During Media Import",
                    "Project rename was overwritten."
                );

                assert(
                    project(target.id).config.scenes
                        .find(
                            (scene) =>
                                scene.id === target.sceneId
                        ).name === "Edited Scene",
                    "Scene edit was overwritten."
                );

                results.push(
                    "Concurrent project edits preserved"
                );
            }

            // TEST 6: Failed import changes no assets.
            {
                const target = await openFixture(
                    "Media Race Test 6"
                );

                const before = JSON.stringify(
                    project(target.id).config
                );

                await chooseFile(imageA);

                release(imageA, true);

                await wait(() =>
                    !importButton().disabled
                );

                assert(
                    assets(target.id).length === 0,
                    "Failed import registered an asset."
                );

                assert(
                    JSON.stringify(project(target.id).config)
                        === before,
                    "Failed import changed project data."
                );

                assert(
                    document.querySelector(
                        ".media-library [role='status']"
                    )?.textContent.includes(
                        "Could not read media file."
                    ),
                    "Import failure was not reported."
                );

                results.push(
                    "Failed import leaves project unchanged"
                );
            }

            // TEST 7: Successful import after failure.
            {
                const target = await openFixture(
                    "Media Race Test 7"
                );

                await chooseFile(imageA);

                release(imageA, true);

                await wait(() =>
                    !importButton().disabled
                );

                await chooseFile(imageB);

                release(imageB);

                await waitForImport(target.id, 1);

                assert(
                    assets(target.id)[0].name === imageB.name,
                    "Recovery imported the wrong image."
                );

                assert(
                    !document.querySelector(
                        ".media-library [role='status']"
                    )?.textContent.includes(
                        "Could not read media file."
                    ),
                    "Previous error was not cleared."
                );

                results.push(
                    "Media import recovers after failure"
                );
            }

            assert(
                pending.size === 0,
                "Unreleased media requests remain."
            );

            return results;
        } finally {
            FileReader.prototype.readAsDataURL =
                nativeRead;

            HTMLInputElement.prototype.click =
                nativeClick;
        }
    });

    assert.equal(results.length, 7);

    for (const result of results) {
        console.log(`PASS: ${result}`);
    }

    console.log(
        "\nALL 7 MEDIA LIBRARY RACE-CONDITION TESTS PASSED"
    );
} finally {
    await browser.close({
        silent: true,
    });
}
