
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
        const results = [];
        const pending = new Map();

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

            return {
                src,
                file: new File([bytes], name, {
                    type: "image/png",
                }),
            };
        }

        const original = makeImage(
            "#ff0000",
            "original.png"
        );

        const imageA = makeImage(
            "#00ff00",
            "race-a.png"
        );

        const imageB = makeImage(
            "#0000ff",
            "race-b.png"
        );

        const nativeRead =
            FileReader.prototype.readAsDataURL;

        FileReader.prototype.readAsDataURL =
            function (file) {
                if (!file.name.startsWith("race-")) {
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

        function release(name, fail = false) {
            const request = pending.get(name);

            assert(request, `Missing request: ${name}`);

            pending.delete(name);

            if (fail) request.fail();
            else request.release();
        }

        function project(id) {
            return store.getState().projects.find(
                (item) => item.id === id
            );
        }

        function element(id, sceneId) {
            return project(id)?.config.scenes
                .find((scene) => scene.id === sceneId)
                ?.elements.find(
                    (item) => item.id === "race-image"
                );
        }

        function replacementInput() {
            return [...document.querySelectorAll(
                'input[type="file"]'
            )].find((input) =>
                input.closest("label")
                    ?.textContent.includes("Replace image")
            );
        }

        function layerAction(name) {
            const button = [...document.querySelectorAll(
                '[aria-label="Layer actions"] button'
            )].find(
                (item) => item.textContent.trim() === name
            );

            assert(button, `Layer action missing: ${name}`);
            assert(!button.disabled, `${name} is disabled.`);

            button.click();
        }

        async function chooseImage(image) {
            const input = replacementInput();

            assert(input, "Replacement input missing.");
            assert(!input.disabled, "Replacement is disabled.");

            const transfer = new DataTransfer();

            transfer.items.add(image.file);

            input.files = transfer.files;

            input.dispatchEvent(
                new Event("change", { bubbles: true })
            );

            await wait(
                () => pending.has(image.file.name),
                "Image request was not intercepted."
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

            const image = {
                id: "race-image",
                name: "Race Test Image",
                type: "image",
                src: original.src,
                position: { x: 50, y: 50 },
                width: 300,
                opacity: 1,
                rotation: 0,
            };

            store.getState().updateProjectConfig(id, {
                ...current.config,
                scenes: [
                    {
                        ...first,
                        elements: [image],
                    },
                    {
                        ...structuredClone(first),
                        id: secondId,
                        name: "Race Scene Two",
                        elements: [],
                    },
                ],
            });

            store.getState().openProject(id);

            useSceneStore.getState().selectScene(
                id,
                first.id
            );

            await wait(() =>
                !document.querySelector(".dashboard")
            );

            const layers = () =>
                [...document.querySelectorAll("button")]
                    .find((button) =>
                        button.textContent.trim() === "Layers" ||
                        button.getAttribute("aria-label") === "Layers" ||
                        button.getAttribute("title") === "Layers"
                    );

            await wait(
                () => layers(),
                "Layers tab not found."
            );

            layers().click();

            await wait(() =>
                document.querySelector(".element-layers")
            );

            const card = [...document.querySelectorAll(
                ".element-layers .element-card"
            )].find((button) =>
                button.textContent.includes("Race Test Image")
            );

            assert(card, "Image layer not found.");

            card.click();

            await wait(
                () => replacementInput(),
                "Image inspector did not open."
            );

            return {
                id,
                sceneId: first.id,
                secondId,
            };
        }

        async function finishLateRequest() {
            // The real FileReader and image decoder still
            // need time to finish after being released.
            await new Promise((resolve) =>
                setTimeout(resolve, 500)
            );

            await settle();
        }

        try {
            await wait(() =>
                document.querySelector(".dashboard")
            );

            // TEST 1: Latest successful replacement wins.
            {
                const target = await openFixture("Race Test 1");

                await chooseImage(imageA);
                await chooseImage(imageB);

                release("race-b.png");

                await wait(() =>
                    element(target.id, target.sceneId)?.src
                        === imageB.src
                );

                release("race-a.png");
                await finishLateRequest();

                assert(
                    element(target.id, target.sceneId)?.src
                        === imageB.src,
                    "Older image overwrote newer image."
                );

                results.push(
                    "Latest image replacement wins"
                );
            }

            // TEST 2: Late failure cannot overwrite success.
            {
                const target = await openFixture("Race Test 2");

                await chooseImage(imageA);
                await chooseImage(imageB);

                release("race-b.png");

                await wait(() =>
                    element(target.id, target.sceneId)?.src
                        === imageB.src
                );

                release("race-a.png", true);
                await finishLateRequest();

                assert(
                    element(target.id, target.sceneId)?.src
                        === imageB.src,
                    "Stale failure changed the image."
                );

                assert(
                    !document.body.textContent.includes(
                        "Could not read media file."
                    ),
                    "Stale failure displayed an error."
                );

                results.push(
                    "Late image failure ignored"
                );
            }

            // TEST 3: Older success cannot override newer failure.
            {
                const target = await openFixture("Race Test 3");

                await chooseImage(imageA);
                await chooseImage(imageB);

                release("race-b.png", true);

                await wait(() =>
                    document.body.textContent.includes(
                        "Could not read media file."
                    )
                );

                release("race-a.png");
                await finishLateRequest();

                assert(
                    element(target.id, target.sceneId)?.src
                        === original.src,
                    "Stale success replaced original image."
                );

                results.push(
                    "Stale success ignored after newer failure"
                );
            }

            // TEST 4: Locking invalidates pending replacement.
            {
                const target = await openFixture("Race Test 4");

                await chooseImage(imageA);

                layerAction("Lock");

                await wait(() =>
                    element(target.id, target.sceneId)?.locked
                );

                release("race-a.png");
                await finishLateRequest();

                assert(
                    element(target.id, target.sceneId)?.src
                        === original.src,
                    "Locked image was modified."
                );

                assert(
                    replacementInput()?.disabled,
                    "Locked replacement input is enabled."
                );

                results.push(
                    "Locked element protected"
                );
            }

            // TEST 5: Deletion invalidates pending replacement.
            {
                const target = await openFixture("Race Test 5");

                await chooseImage(imageA);

                layerAction("Remove");

                await wait(() =>
                    !element(target.id, target.sceneId)
                );

                release("race-a.png");
                await finishLateRequest();

                assert(
                    !element(target.id, target.sceneId),
                    "Deleted image was recreated."
                );

                results.push(
                    "Deleted element protected"
                );
            }

            // TEST 6: Scene switch invalidates replacement.
            {
                const target = await openFixture("Race Test 6");

                await chooseImage(imageA);

                useSceneStore.getState().selectScene(
                    target.id,
                    target.secondId
                );

                await wait(() => !replacementInput());

                release("race-a.png");
                await finishLateRequest();

                assert(
                    element(target.id, target.sceneId)?.src
                        === original.src,
                    "Previous scene was modified."
                );

                const second = project(target.id)
                    .config.scenes.find(
                        (scene) => scene.id === target.secondId
                    );

                assert(
                    second.elements.length === 0,
                    "Image leaked into another scene."
                );

                results.push(
                    "Scene switching protected"
                );
            }

            // TEST 7: Project switch invalidates replacement.
            {
                const target = await openFixture("Race Test 7");

                await chooseImage(imageA);

                store.getState().closeProject();

                await wait(() =>
                    document.querySelector(".dashboard")
                );

                const otherId = store.getState().addProject({
                    name: "Unrelated Race Project",
                });

                const before = JSON.stringify(
                    project(otherId).config
                );

                store.getState().openProject(otherId);

                await wait(() =>
                    !document.querySelector(".dashboard")
                );

                release("race-a.png");
                await finishLateRequest();

                assert(
                    element(target.id, target.sceneId)?.src
                        === original.src,
                    "Closed project was modified."
                );

                assert(
                    JSON.stringify(project(otherId).config)
                        === before,
                    "Unrelated project was modified."
                );

                results.push(
                    "Project switching protected"
                );
            }

            // TEST 8: Valid replacement after failure.
            {
                const target = await openFixture("Race Test 8");

                await chooseImage(imageA);

                release("race-a.png", true);

                await wait(() =>
                    document.body.textContent.includes(
                        "Could not read media file."
                    )
                );

                await chooseImage(imageB);

                release("race-b.png");

                await wait(() =>
                    element(target.id, target.sceneId)?.src
                        === imageB.src
                );

                await settle();

                assert(
                    !document.body.textContent.includes(
                        "Could not read media file."
                    ),
                    "Previous error was not cleared."
                );

                results.push(
                    "Replacement recovers after failure"
                );
            }

            assert(
                pending.size === 0,
                "Unreleased image requests remain."
            );

            return results;
        } finally {
            FileReader.prototype.readAsDataURL =
                nativeRead;
        }
    });

    assert.equal(results.length, 8);

    for (const result of results) {
        console.log(`PASS: ${result}`);
    }

    console.log(
        "\nALL 8 IMAGE RACE-CONDITION TESTS PASSED"
    );
} finally {
    await browser.close({
        silent: true,
    });
}
