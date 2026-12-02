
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

        const store = useProjectStore;
        const results = [];

        function assert(condition, message) {
            if (!condition) throw new Error(message);
        }

        async function wait(check, message) {
            for (let i = 0; i < 400; i++) {
                if (check()) return;

                await new Promise((resolve) =>
                    setTimeout(resolve, 50)
                );
            }

            throw new Error(
                message ?? "Timed out waiting for Studio."
            );
        }

        await wait(() =>
            document.querySelector(".dashboard")
        );

        const fixtureId = store.getState().addProject({
            name: "Media Integrity Original",
        });

        const original = structuredClone(
            store.getState().projects.find(
                (project) => project.id === fixtureId
            )
        );

        assert(original, "Fixture project was not created.");

        // Generate a real PNG image.
        const canvas = document.createElement("canvas");

        canvas.width = 64;
        canvas.height = 48;

        const context = canvas.getContext("2d");

        context.fillStyle = "#FBC32E";
        context.fillRect(0, 0, 64, 48);

        const src = canvas.toDataURL("image/png");

        const asset = {
            id: "integrity-image",
            name: "Integrity Image.png",
            type: "image",
            mimeType: "image/png",
            src,
            sizeBytes: atob(src.split(",")[1]).length,
            width: 64,
            height: 48,
            createdAt: new Date().toISOString(),
        };

        function makeConfig(name) {
            const config = structuredClone(original.config);

            config.id = `taa-${crypto.randomUUID()}`;
            config.title = name;

            config.assets = [
                structuredClone(asset),
            ];

            config.scenes[0].elements = [
                {
                    id: "integrity-element",
                    name: "Integrity Element",
                    type: "image",
                    assetId: asset.id,
                    position: { x: 50, y: 50 },
                    width: 300,
                    opacity: 1,
                    rotation: 0,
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

            const button = [...document.querySelectorAll(
                ".dashboard-action"
            )].find((item) =>
                item.textContent.includes(action)
            );

            assert(
                button,
                `Dashboard action not found: ${action}`
            );

            button.click();

            await wait(() =>
                document.querySelector("dialog[open]")
            );

            const dialog = document.querySelector(
                "dialog[open]"
            );

            assert(
                dialog.querySelector("h2")
                    ?.textContent.includes(action),
                `Incorrect dialog opened: ${action}`
            );

            return dialog;
        }

        function selectFile(dialog, config, restore) {
            const contents = JSON.stringify(
                restore ? makeBackup(config) : config
            );

            const name = restore
                ? "integrity.taa-backup.json"
                : "integrity.json";

            const transfer = new DataTransfer();

            transfer.items.add(
                new File([contents], name, {
                    type: "application/json",
                })
            );

            const input = dialog.querySelector(
                'input[type="file"]'
            );

            assert(input, "Import file input missing.");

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

        async function cancel(dialog) {
            dialog.querySelector(
                ".studio-dialog-footer button:first-child"
            ).click();

            await wait(() =>
                !document.querySelector("dialog[open]")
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

            assert(
                error,
                `Invalid configuration accepted: ${label}`
            );

            const message = error.textContent.trim();

            assert(
                expected.test(message),
                `Unexpected error for ${label}: ${message}`
            );

            assert(
                !dialog.querySelector(".import-success"),
                `Invalid configuration marked successful: ${label}`
            );

            assert(
                submitButton(dialog).disabled,
                `Invalid configuration is importable: ${label}`
            );

            assert(
                snapshot() === before,
                `Validation changed existing projects: ${label}`
            );

            await cancel(dialog);

            assert(
                snapshot() === before,
                `Rejected import changed existing projects: ${label}`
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

            assert(
                !dialog.querySelector(".dialog-error"),
                `Valid configuration rejected: ${
                    dialog.querySelector(".dialog-error")
                        ?.textContent
                }`
            );

            assert(
                dialog.querySelector(".import-success"),
                `Valid configuration not accepted: ${label}`
            );

            assert(
                !submitButton(dialog).disabled,
                `Valid configuration cannot be submitted: ${label}`
            );

            assert(
                store.getState().projects.length ===
                    before.length,
                "Validation imported a project before submission."
            );

            submitButton(dialog).click();

            await wait(() =>
                !document.querySelector("dialog[open]")
            );

            await wait(
                () =>
                    store.getState().projects.length ===
                        before.length + 1,
                `Project was not imported: ${label}`
            );

            const imported = store.getState().projects.find(
                (project) => project.name === config.title
            );

            assert(imported, "Imported project not found.");

            // Project identifiers can be normalized by
            // Studio, so compare configuration content.
            const normalize = ({ id, title, ...rest }) =>
                rest;

            assert(
                JSON.stringify(normalize(imported.config)) ===
                    JSON.stringify(normalize(config)),
                `Imported configuration changed: ${label}`
            );

            for (const previous of before) {
                const current =
                    store.getState().projects.find(
                        (project) => project.id === previous.id
                    );

                assert(
                    JSON.stringify(current) ===
                        JSON.stringify(previous),
                    `Existing project changed: ${previous.name}`
                );
            }

            store.getState().closeProject();

            await wait(() =>
                document.querySelector(".dashboard")
            );

            results.push(
                `${restore ? "Backup" : "JSON"}: ${label}`
            );
        }

        const invalidCases = [
            {
                label: "Missing referenced asset rejected",
                expected: /asset|media|reference/i,
                mutate(config) {
                    config.scenes[0].elements[0].assetId =
                        "missing-asset";
                },
            },
            {
                label: "Duplicate asset ID rejected",
                expected: /duplicate|asset/i,
                mutate(config) {
                    config.assets.push(
                        structuredClone(config.assets[0])
                    );
                },
            },
            {
                label: "Conflicting image sources rejected",
                expected: /source|assetId|reference|image/i,
                mutate(config) {
                    config.scenes[0].elements[0].src = src;
                },
            },
            {
                label: "Incorrect image width rejected",
                expected: /dimension|width|media/i,
                mutate(config) {
                    config.assets[0].width = 65;
                },
            },
            {
                label: "Incorrect image height rejected",
                expected: /dimension|height|media/i,
                mutate(config) {
                    config.assets[0].height = 49;
                },
            },
            {
                label: "Corrupted PNG with valid signature rejected",
                expected: /decode|image|media|load/i,
                mutate(config) {
                    const signature = Uint8Array.from([
                        137, 80, 78, 71,
                        13, 10, 26, 10,
                    ]);

                    const payload = btoa(
                        String.fromCharCode(...signature)
                    );

                    config.assets[0].src =
                        `data:image/png;base64,${payload}`;

                    config.assets[0].sizeBytes =
                        signature.length;
                },
            },
            {
                label: "Incorrect file size rejected",
                expected: /size|length|bytes|media/i,
                mutate(config) {
                    config.assets[0].sizeBytes += 1;
                },
            },
            {
                label: "MIME type mismatch rejected",
                expected: /mime|format|source|media|image/i,
                mutate(config) {
                    config.assets[0].mimeType =
                        "image/jpeg";
                },
            },
            {
                label: "Unsupported media type rejected",
                expected: /unsupported|type|media/i,
                mutate(config) {
                    config.assets[0].type = "video";
                },
            },
        ];

        for (const restore of [false, true]) {
            const mode = restore ? "Backup" : "JSON";

            // Nine malformed configurations per mode.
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

            // Valid reusable media after invalid imports.
            await acceptConfig(
                makeConfig(`${mode} Valid Reusable Media`),
                restore,
                "Valid reusable media accepted after rejection"
            );

            // Legacy projects without a media library.
            const legacy = makeConfig(
                `${mode} Valid Legacy Image`
            );

            delete legacy.assets;

            const image = legacy.scenes[0].elements[0];

            delete image.assetId;
            image.src = src;

            await acceptConfig(
                legacy,
                restore,
                "Legacy direct image accepted"
            );
        }

        assert(
            JSON.stringify(
                store.getState().projects.find(
                    (project) => project.id === fixtureId
                )
            ) === JSON.stringify(original),
            "Original fixture project was modified."
        );

        return results;
    });

    assert.equal(
        results.length,
        22,
        "Expected 22 media integrity checks."
    );

    for (const result of results) {
        console.log(`PASS: ${result}`);
    }

    console.log(
        "\nALL 22 MEDIA INTEGRITY CHECKS PASSED"
    );
} finally {
    await browser.close({
        silent: true,
    });
}
