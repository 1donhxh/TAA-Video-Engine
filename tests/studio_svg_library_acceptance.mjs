
import assert from "node:assert/strict";
import { openBrowser } from "@remotion/renderer";

const base =
    process.argv[2] ?? "http://127.0.0.1:5174";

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

        function expect(condition, message) {
            if (!condition) {
                throw new Error(message);
            }
        }

        async function wait(check, message) {
            for (let i = 0; i < 400; i++) {
                if (check()) return;

                await new Promise((resolve) =>
                    setTimeout(resolve, 50)
                );
            }

            throw new Error(message);
        }

        function pass(label) {
            results.push(label);
        }

        const namespace =
            "http://www.w3.org/2000/svg";

        const rectangleSource =
            `<svg xmlns="${namespace}" ` +
            'viewBox="0 0 200 100">' +
            '<rect width="200" height="100" ' +
            'fill="#FBC32E"/>' +
            "</svg>";

        const circleSource =
            `<svg xmlns="${namespace}" ` +
            'width="120" height="120">' +
            '<circle cx="60" cy="60" r="55" ' +
            'fill="#22C55E"/>' +
            "</svg>";

        const unsafeSource =
            `<svg xmlns="${namespace}" ` +
            'viewBox="0 0 100 100">' +
            "<script>alert(1)</script>" +
            "</svg>";

        function svgFile(source, name) {
            return new File([source], name, {
                type: "image/svg+xml",
            });
        }

        const nativeClick =
            HTMLInputElement.prototype.click;

        HTMLInputElement.prototype.click =
            function () {
                if (
                    this.type === "file" &&
                    this.closest(".media-library")
                ) {
                    return;
                }

                return nativeClick.call(this);
            };

        let projectId;

        try {
            await wait(
                () => document.querySelector(".dashboard"),
                "Dashboard did not load."
            );

            projectId = store.getState().addProject({
                name: "Automated SVG Acceptance",
            });

            function project() {
                return store.getState().projects.find(
                    (item) => item.id === projectId
                );
            }

            function assets() {
                return project().config.assets ?? [];
            }

            const first = project().config.scenes[0];
            const secondId = crypto.randomUUID();

            store.getState().updateProjectConfig(
                projectId,
                {
                    ...project().config,
                    assets: [],
                    scenes: [
                        { ...first, elements: [] },
                        {
                            ...structuredClone(first),
                            id: secondId,
                            name: "SVG Scene Two",
                            elements: [],
                        },
                    ],
                }
            );

            store.getState().openProject(projectId);

            useSceneStore.getState().selectScene(
                projectId,
                first.id
            );

            function mediaTab() {
                return [...document.querySelectorAll(
                    ".editor-sidebar-switcher button"
                )].find(
                    (button) =>
                        button.textContent.trim() === "Media"
                );
            }

            await wait(
                () => mediaTab(),
                "Media tab not found."
            );

            mediaTab().click();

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

            function status() {
                return document.querySelector(
                    ".media-library [role='status']"
                )?.textContent ?? "";
            }

            await wait(
                () => importButton() && fileInput(),
                "Media Library did not open."
            );

            async function chooseFile(file) {
                await wait(
                    () => importButton() &&
                        !importButton().disabled,
                    "Import button unavailable."
                );

                importButton().click();

                const transfer = new DataTransfer();
                transfer.items.add(file);

                const input = fileInput();
                input.files = transfer.files;

                input.dispatchEvent(
                    new Event("change", {
                        bubbles: true,
                    })
                );
            }

            async function importAsset(file, count) {
                await chooseFile(file);

                await wait(
                    () => assets().length === count,
                    `Expected ${count} assets.`
                );

                await wait(
                    () => !importButton().disabled,
                    "Import did not finish."
                );
            }

            await importAsset(
                svgFile(
                    rectangleSource,
                    "rectangle.svg"
                ),
                1
            );

            const rectangle = assets()[0];

            expect(
                rectangle.type === "svg" &&
                rectangle.mimeType === "image/svg+xml",
                "Incorrect SVG classification."
            );

            pass("SVG imported through Media Library");

            expect(
                rectangle.width === 200 &&
                rectangle.height === 100,
                "Incorrect viewBox dimensions."
            );

            pass("ViewBox dimensions preserved");

            expect(
                atob(rectangle.src.split(",")[1]) ===
                    rectangleSource,
                "SVG source changed."
            );

            pass("Original SVG source preserved");

            await importAsset(
                svgFile(circleSource, "circle.svg"),
                2
            );

            const circle = assets()[1];

            expect(
                circle.width === 120 &&
                circle.height === 120,
                "Incorrect explicit dimensions."
            );

            pass("Explicit SVG dimensions preserved");

            await wait(
                () => {
                    const images = [
                        ...document.querySelectorAll(
                            ".media-asset-card img"
                        ),
                    ];

                    return images.length === 2 &&
                        images.every(
                            (image) =>
                                image.complete &&
                                image.naturalWidth > 0
                        );
                },
                "SVG thumbnails failed to decode."
            );

            pass("Both SVG thumbnails decode");

            const beforeUnsafe = JSON.stringify(
                project().config
            );

            await chooseFile(
                svgFile(unsafeSource, "unsafe.svg")
            );

            await wait(
                () => /unsafe|unsupported|not allowed/i
                    .test(status()) &&
                    !importButton().disabled,
                "Unsafe SVG rejection not reported."
            );

            pass("Unsafe SVG rejected");

            expect(
                JSON.stringify(project().config) ===
                    beforeUnsafe,
                "Rejected import changed project data."
            );

            pass("Rejected import preserves project");

            const canvas =
                document.createElement("canvas");

            canvas.width = 64;
            canvas.height = 48;

            const context = canvas.getContext("2d");

            context.fillStyle = "#EF4444";
            context.fillRect(0, 0, 64, 48);

            const png = canvas.toDataURL("image/png");

            const bytes = Uint8Array.from(
                atob(png.split(",")[1]),
                (character) => character.charCodeAt(0)
            );

            await importAsset(
                new File([bytes], "raster.png", {
                    type: "image/png",
                }),
                3
            );

            expect(
                assets()[2].type === "image",
                "Raster import failed."
            );

            pass("Raster import works after SVG rejection");

            function card(name) {
                return [...document.querySelectorAll(
                    ".media-asset-card"
                )].find(
                    (item) =>
                        item.textContent.includes(name)
                );
            }

            function scene(id) {
                return project().config.scenes.find(
                    (item) => item.id === id
                );
            }

            async function addAsset(name, sceneId, count) {
                const button = card(name)?.querySelector(
                    ".media-add-button"
                );

                expect(
                    button && !button.disabled,
                    `Cannot insert ${name}.`
                );

                button.click();

                await wait(
                    () =>
                        scene(sceneId).elements.length ===
                            count,
                    `Asset insertion failed: ${name}`
                );
            }

            const initialAssets =
                JSON.stringify(assets());

            await addAsset(
                "rectangle.svg",
                first.id,
                1
            );

            const element =
                scene(first.id).elements[0];

            expect(
                element.type === "image" &&
                element.assetId === rectangle.id &&
                !("src" in element),
                "Incorrect reusable SVG element."
            );

            pass("SVG inserted using asset reference");

            await addAsset(
                "rectangle.svg",
                first.id,
                2
            );

            expect(
                scene(first.id).elements.every(
                    (item) =>
                        item.assetId === rectangle.id
                ),
                "Repeated insertion lost asset reference."
            );

            pass("Multiple elements reuse one SVG");

            useSceneStore.getState().selectScene(
                projectId,
                secondId
            );

            await wait(
                () => document.querySelector(
                    ".element-library-target"
                )?.textContent.includes("SVG Scene Two"),
                "Scene switch failed."
            );

            await addAsset(
                "rectangle.svg",
                secondId,
                1
            );

            expect(
                scene(secondId).elements[0].assetId ===
                    rectangle.id,
                "Cross-scene reference failed."
            );

            pass("SVG reused across scenes");

            expect(
                JSON.stringify(assets()) === initialAssets,
                "SVG reuse duplicated asset storage."
            );

            pass("Reusable asset storage remains unchanged");

            await wait(
                () => card("rectangle.svg")
                    ?.querySelector(".media-delete-button")
                    ?.disabled,
                "Referenced SVG deletion is not blocked."
            );

            pass("Referenced SVG deletion blocked");

            const deleteButton = card("circle.svg")
                ?.querySelector(".media-delete-button");

            expect(
                deleteButton && !deleteButton.disabled,
                "Unused SVG cannot be deleted."
            );

            deleteButton.click();

            await wait(
                () => assets().length === 2,
                "Unused SVG deletion failed."
            );

            expect(
                !assets().some(
                    (asset) => asset.id === circle.id
                ),
                "Deleted SVG remains registered."
            );

            pass("Unused SVG deletion succeeds");

            return results;
        } finally {
            HTMLInputElement.prototype.click =
                nativeClick;

            if (projectId) {
                store.getState().closeProject();
                store.getState().deleteProject(projectId);
            }
        }
    });

    for (const result of results) {
        console.log(`PASS: ${result}`);
    }

    assert.equal(results.length, 14);

    console.log(
        "\nALL 14 SVG LIBRARY ACCEPTANCE CHECKS PASSED"
    );
} finally {
    await browser.close({ silent: true });
}
