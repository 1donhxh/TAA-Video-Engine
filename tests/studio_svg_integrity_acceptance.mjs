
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

        await wait(
            () => document.querySelector(".dashboard"),
            "Dashboard did not load."
        );

        const fixtureId = store.getState().addProject({
            name: "SVG Integrity Original",
        });

        const original = structuredClone(
            store.getState().projects.find(
                (project) => project.id === fixtureId
            )
        );

        const namespace =
            "http://www.w3.org/2000/svg";

        const safeSource =
            `<svg xmlns="${namespace}" ` +
            'viewBox="0 0 200 100">' +
            '<rect width="200" height="100" ' +
            'fill="#FBC32E"/>' +
            "</svg>";

        function encode(source) {
            const bytes =
                new TextEncoder().encode(source);

            return {
                src:
                    "data:image/svg+xml;base64," +
                    btoa(String.fromCharCode(...bytes)),
                sizeBytes: bytes.length,
            };
        }

        const asset = {
            id: "integrity-svg",
            name: "Integrity SVG.svg",
            type: "svg",
            mimeType: "image/svg+xml",
            ...encode(safeSource),
            width: 200,
            height: 100,
            createdAt: new Date().toISOString(),
        };

        const canvas = document.createElement("canvas");

        canvas.width = 64;
        canvas.height = 48;

        const context = canvas.getContext("2d");

        context.fillStyle = "#22C55E";
        context.fillRect(0, 0, 64, 48);

        const rasterSource =
            canvas.toDataURL("image/png");

        const raster = {
            id: "integrity-raster",
            name: "Integrity Raster.png",
            type: "image",
            mimeType: "image/png",
            src: rasterSource,
            sizeBytes:
                atob(rasterSource.split(",")[1]).length,
            width: 64,
            height: 48,
            createdAt: new Date().toISOString(),
        };

        function makeConfig(name) {
            const config =
                structuredClone(original.config);

            config.id = `taa-${crypto.randomUUID()}`;
            config.title = name;

            config.assets = [
                structuredClone(asset),
            ];

            const first = config.scenes[0];

            const element = {
                id: "svg-element-one",
                name: "SVG Element One",
                type: "image",
                assetId: asset.id,
                position: { x: 50, y: 50 },
                width: 240,
                height: 120,
                opacity: 0.75,
                rotation: 30,
            };

            first.elements = [element];

            config.scenes = [
                first,
                {
                    ...structuredClone(first),
                    id: crypto.randomUUID(),
                    name: "SVG Scene Two",
                    elements: [
                        {
                            ...structuredClone(element),
                            id: "svg-element-two",
                            name: "SVG Element Two",
                        },
                    ],
                },
            ];

            return config;
        }

        function makeBackup(config) {
            return {
                format: "taa-studio-project-backup",
                version: 1,
                project: {
                    ...structuredClone(original),
                    id: config.id,
                    name: config.title,
                    config,
                },
            };
        }

        function snapshot() {
            return JSON.stringify(
                store.getState().projects
            );
        }

        async function openDialog(restore) {
            const action = restore
                ? "Restore Backup"
                : "Import Project";

            const button = [
                ...document.querySelectorAll(
                    ".dashboard-action"
                ),
            ].find((item) =>
                item.textContent.includes(action)
            );

            expect(
                button,
                `Dashboard action missing: ${action}`
            );

            button.click();

            await wait(
                () => document.querySelector("dialog[open]"),
                "Import dialog did not open."
            );

            return document.querySelector("dialog[open]");
        }

        function selectFile(dialog, config, restore) {
            const contents = JSON.stringify(
                restore ? makeBackup(config) : config
            );

            const name = restore
                ? "svg-integrity.taa-backup.json"
                : "svg-integrity.json";

            const transfer = new DataTransfer();

            transfer.items.add(
                new File([contents], name, {
                    type: "application/json",
                })
            );

            const input = dialog.querySelector(
                'input[type="file"]'
            );

            expect(input, "Import file input missing.");

            input.files = transfer.files;

            input.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                })
            );
        }

        function submitButton(dialog) {
            return dialog.querySelector(
                ".studio-dialog-footer button:last-child"
            );
        }

        async function rejectConfig(
            config,
            restore,
            label,
            expected
        ) {
            const before = snapshot();

            const dialog = await openDialog(restore);

            selectFile(dialog, config, restore);

            await wait(
                () =>
                    dialog.querySelector(".dialog-error") ||
                    dialog.querySelector(".import-success"),
                `No validation result: ${label}`
            );

            const error = dialog.querySelector(
                ".dialog-error"
            );

            expect(
                error,
                `Invalid configuration accepted: ${label}`
            );

            expect(
                expected.test(error.textContent),
                `Unexpected rejection: ${error.textContent}`
            );

            expect(
                !dialog.querySelector(".import-success"),
                "Invalid configuration marked successful."
            );

            expect(
                submitButton(dialog).disabled,
                "Invalid configuration can be submitted."
            );

            expect(
                snapshot() === before,
                "Validation changed existing projects."
            );

            dialog.querySelector(
                ".studio-dialog-footer button:first-child"
            ).click();

            await wait(
                () => !document.querySelector("dialog[open]"),
                "Dialog did not close."
            );

            expect(
                snapshot() === before,
                "Rejected import changed existing projects."
            );

            results.push(
                `${restore ? "Backup" : "JSON"}: ${label}`
            );
        }

        async function acceptConfig(
            config,
            restore,
            label
        ) {
            const before = structuredClone(
                store.getState().projects
            );

            const dialog = await openDialog(restore);

            selectFile(dialog, config, restore);

            await wait(
                () =>
                    dialog.querySelector(".import-success") ||
                    dialog.querySelector(".dialog-error"),
                `No validation result: ${label}`
            );

            expect(
                !dialog.querySelector(".dialog-error"),
                `Valid SVG rejected: ${
                    dialog.querySelector(".dialog-error")
                        ?.textContent
                }`
            );

            expect(
                !submitButton(dialog).disabled,
                "Valid project cannot be submitted."
            );

            expect(
                store.getState().projects.length ===
                    before.length,
                "Project imported before confirmation."
            );

            submitButton(dialog).click();

            await wait(
                () => !document.querySelector("dialog[open]"),
                "Import dialog did not close."
            );

            await wait(
                () =>
                    store.getState().projects.length ===
                        before.length + 1,
                "Imported project was not registered."
            );

            const imported =
                store.getState().projects.find(
                    (project) =>
                        project.name === config.title
                );

            expect(imported, "Imported project missing.");

            const normalize = ({ id, title, ...rest }) =>
                rest;

            expect(
                JSON.stringify(normalize(imported.config)) ===
                    JSON.stringify(normalize(config)),
                "Imported SVG configuration changed."
            );

            for (const previous of before) {
                const current =
                    store.getState().projects.find(
                        (project) =>
                            project.id === previous.id
                    );

                expect(
                    JSON.stringify(current) ===
                        JSON.stringify(previous),
                    "Existing project was modified."
                );
            }

            store.getState().closeProject();

            await wait(
                () => document.querySelector(".dashboard"),
                "Dashboard did not reopen."
            );

            results.push(
                `${restore ? "Backup" : "JSON"}: ${label}`
            );
        }

        const invalidCases = [
            {
                label: "Missing SVG reference rejected",
                expected: /reference|asset|media/i,
                mutate(config) {
                    config.scenes[0].elements[0].assetId =
                        "missing-svg";
                },
            },
            {
                label: "Duplicate SVG asset rejected",
                expected: /duplicate/i,
                mutate(config) {
                    config.assets.push(
                        structuredClone(config.assets[0])
                    );
                },
            },
            {
                label: "Conflicting sources rejected",
                expected: /conflict|source/i,
                mutate(config) {
                    config.scenes[0].elements[0].src =
                        rasterSource;
                },
            },
            {
                label: "Incorrect SVG width rejected",
                expected: /dimension|width/i,
                mutate(config) {
                    config.assets[0].width = 201;
                },
            },
            {
                label: "Incorrect SVG height rejected",
                expected: /dimension|height/i,
                mutate(config) {
                    config.assets[0].height = 101;
                },
            },
            {
                label: "Incorrect SVG size rejected",
                expected: /size|encoding|length/i,
                mutate(config) {
                    config.assets[0].sizeBytes++;
                },
            },
            {
                label: "Incorrect SVG MIME rejected",
                expected: /format|mime|source/i,
                mutate(config) {
                    config.assets[0].mimeType =
                        "image/png";
                },
            },
            {
                label: "Script-containing SVG rejected",
                expected: /script|unsafe|not allowed/i,
                mutate(config) {
                    Object.assign(
                        config.assets[0],
                        encode(safeSource.replace(
                            "</svg>",
                            "<script>alert(1)</script></svg>"
                        ))
                    );
                },
            },
            {
                label: "External SVG reference rejected",
                expected: /unsafe|not allowed|external/i,
                mutate(config) {
                    Object.assign(
                        config.assets[0],
                        encode(safeSource.replace(
                            "</svg>",
                            '<image href="https://example.com/a.png"/></svg>'
                        ))
                    );
                },
            },
            {
                label: "Malformed SVG rejected",
                expected: /unsafe|xml|invalid/i,
                mutate(config) {
                    Object.assign(
                        config.assets[0],
                        encode(safeSource.replace(
                            "</svg>",
                            ""
                        ))
                    );
                },
            },
        ];

        for (const restore of [false, true]) {
            const mode = restore ? "Backup" : "JSON";

            for (const test of invalidCases) {
                const config = makeConfig(
                    `${mode} ${test.label}`
                );

                test.mutate(config);

                await rejectConfig(
                    config,
                    restore,
                    test.label,
                    test.expected
                );
            }

            await acceptConfig(
                makeConfig(`${mode} Valid SVG`),
                restore,
                "Valid reusable SVG preserved"
            );

            const mixed = makeConfig(
                `${mode} Mixed Media`
            );

            mixed.assets.push(
                structuredClone(raster)
            );

            mixed.scenes[0].elements.push({
                id: "mixed-raster-element",
                name: "Mixed Raster Element",
                type: "image",
                assetId: raster.id,
                position: { x: 25, y: 25 },
                width: 160,
                height: 120,
            });

            await acceptConfig(
                mixed,
                restore,
                "Mixed SVG and raster project preserved"
            );

            const legacy = makeConfig(
                `${mode} Legacy Raster`
            );

            delete legacy.assets;

            for (const scene of legacy.scenes) {
                for (const element of scene.elements) {
                    delete element.assetId;
                    element.src = rasterSource;
                }
            }

            await acceptConfig(
                legacy,
                restore,
                "Legacy direct raster preserved"
            );
        }

        expect(
            JSON.stringify(
                store.getState().projects.find(
                    (project) => project.id === fixtureId
                )
            ) === JSON.stringify(original),
            "Original fixture project was modified."
        );

        return results;
    });

    for (const result of results) {
        console.log(`PASS: ${result}`);
    }

    assert.equal(results.length, 26);

    console.log(
        "\nALL 26 SVG INTEGRITY CHECKS PASSED"
    );
} finally {
    await browser.close({ silent: true });
}
