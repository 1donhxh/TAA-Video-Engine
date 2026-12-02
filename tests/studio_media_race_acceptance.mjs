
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

        const results = [];

        function assert(condition, message) {
            if (!condition) {
                throw new Error(message);
            }
        }

        async function wait(check, message) {
            for (let attempt = 0; attempt < 200; attempt++) {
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

        await wait(() =>
            document.querySelector(".dashboard")
        );

        const store = useProjectStore;

        const id = store.getState().addProject({
            name: "Race Test Fixture",
        });

        const original = store.getState().projects.find(
            (project) => project.id === id
        );

        assert(original, "Fixture creation failed.");

        const initialCount =
            store.getState().projects.length;

        function makeBackup(name) {
            const project = structuredClone(original);

            project.id = `race-${crypto.randomUUID()}`;
            project.name = name;
            project.config.id = project.id;
            project.config.title = name;

            return JSON.stringify({
                format: "taa-studio-project-backup",
                version: 1,
                project,
            });
        }

        const pending = new Map();

        const nativeText = File.prototype.text;

        File.prototype.text = function () {
            if (!this.name.startsWith("race-")) {
                return nativeText.call(this);
            }

            return new Promise((resolve, reject) => {
                pending.set(this.name, {
                    resolve,
                    reject,
                });
            });
        };

        async function openRestore() {
            const button = document.querySelector(
                ".dashboard-action:last-child"
            );

            assert(button, "Restore button not found.");

            button.click();

            await wait(() =>
                document.querySelector("dialog[open]")
            );

            const dialog = document.querySelector(
                "dialog[open]"
            );

            assert(
                dialog.textContent.includes("Restore Backup"),
                "Unexpected dialog opened."
            );

            return dialog;
        }

        async function selectFile(dialog, name) {
            const input = dialog.querySelector(
                'input[type="file"]'
            );

            assert(input, "File input not found.");

            const transfer = new DataTransfer();

            transfer.items.add(
                new File(["pending"], name, {
                    type: "application/json",
                })
            );

            input.files = transfer.files;

            input.dispatchEvent(
                new Event("change", { bubbles: true })
            );

            await wait(
                () => pending.has(name),
                `Request was not intercepted: ${name}`
            );
        }

        function resolveFile(name, content) {
            const request = pending.get(name);

            assert(request, `Missing request: ${name}`);

            pending.delete(name);
            request.resolve(content);
        }

        function rejectFile(name) {
            const request = pending.get(name);

            assert(request, `Missing request: ${name}`);

            pending.delete(name);
            request.reject(
                new Error("Controlled stale failure")
            );
        }

        function submitButton(dialog) {
            return dialog.querySelector(
                ".studio-dialog-footer button:last-child"
            );
        }

        async function accepted(dialog, name) {
            await wait(
                () =>
                    dialog.querySelector(
                        ".import-success"
                    )?.textContent.includes(name),
                `Backup was not accepted: ${name}`
            );

            assert(
                !submitButton(dialog).disabled,
                "Accepted backup cannot be submitted."
            );
        }

        async function cancel(dialog) {
            dialog.querySelector(
                ".studio-dialog-footer button"
            ).click();

            await wait(() =>
                !document.querySelector("dialog[open]")
            );
        }

        function unchanged() {
            assert(
                store.getState().projects.length ===
                    initialCount,
                "Unexpected project was imported."
            );
        }

        try {
            // TEST 1: Newer selection wins.
            {
                const dialog = await openRestore();

                await selectFile(dialog, "race-a.json");
                await selectFile(dialog, "race-b.json");

                resolveFile(
                    "race-b.json",
                    makeBackup("Newer Backup")
                );

                await accepted(dialog, "Newer Backup");

                resolveFile(
                    "race-a.json",
                    makeBackup("Older Backup")
                );

                await settle();

                assert(
                    dialog.querySelector(
                        ".import-success"
                    )?.textContent.includes("Newer Backup"),
                    "Older request replaced newer backup."
                );

                await cancel(dialog);
                unchanged();

                results.push(
                    "Latest backup selection wins"
                );
            }

            // TEST 2: Stale failure cannot overwrite success.
            {
                const dialog = await openRestore();

                await selectFile(dialog, "race-c.json");
                await selectFile(dialog, "race-d.json");

                resolveFile(
                    "race-d.json",
                    makeBackup("Successful Backup")
                );

                await accepted(
                    dialog,
                    "Successful Backup"
                );

                rejectFile("race-c.json");

                await settle();

                assert(
                    !dialog.querySelector('[role="alert"]'),
                    "Stale error appeared."
                );

                assert(
                    !submitButton(dialog).disabled,
                    "Stale failure disabled valid backup."
                );

                await cancel(dialog);
                unchanged();

                results.push(
                    "Stale failure ignored"
                );
            }

            // TEST 3: Closing invalidates pending requests.
            {
                const dialog = await openRestore();

                await selectFile(dialog, "race-e.json");

                await cancel(dialog);

                const reopened = await openRestore();

                resolveFile(
                    "race-e.json",
                    makeBackup("Cancelled Backup")
                );

                await settle();

                assert(
                    !reopened.querySelector(
                        ".import-success"
                    ),
                    "Cancelled backup leaked into new dialog."
                );

                assert(
                    submitButton(reopened).disabled,
                    "Empty dialog allowed submission."
                );

                await cancel(reopened);
                unchanged();

                results.push(
                    "Closing invalidates pending request"
                );
            }

            // TEST 4: Stale success cannot replace newer failure.
            {
                const dialog = await openRestore();

                await selectFile(dialog, "race-f.json");
                await selectFile(dialog, "race-g.json");

                resolveFile("race-g.json", "{invalid");

                await wait(() =>
                    dialog.querySelector('[role="alert"]')
                );

                resolveFile(
                    "race-f.json",
                    makeBackup("Stale Valid Backup")
                );

                await settle();

                assert(
                    dialog.querySelector('[role="alert"]'),
                    "Older success cleared newer error."
                );

                assert(
                    submitButton(dialog).disabled,
                    "Stale backup became importable."
                );

                await cancel(dialog);
                unchanged();

                results.push(
                    "Stale success ignored after newer failure"
                );
            }

            // TEST 5: Recovery after a failed selection.
            {
                const dialog = await openRestore();

                await selectFile(dialog, "race-h.json");

                resolveFile("race-h.json", "{invalid");

                await wait(() =>
                    dialog.querySelector('[role="alert"]')
                );

                await selectFile(dialog, "race-i.json");

                resolveFile(
                    "race-i.json",
                    makeBackup("Recovered Backup")
                );

                await accepted(dialog, "Recovered Backup");

                assert(
                    !dialog.querySelector('[role="alert"]'),
                    "Previous error was not cleared."
                );

                submitButton(dialog).click();

                await wait(() =>
                    !document.querySelector("dialog[open]")
                );

                assert(
                    store.getState().projects.length ===
                        initialCount + 1,
                    "Recovery did not import exactly one project."
                );

                assert(
                    store.getState().projects.some(
                        (project) =>
                            project.name === "Recovered Backup"
                    ),
                    "Recovered project is missing."
                );

                results.push(
                    "Valid request recovers after failure"
                );
            }

            return results;
        } finally {
            File.prototype.text = nativeText;
        }
    });

    assert.equal(
        results.length,
        5,
        "Expected five completed race-condition tests."
    );

    for (const result of results) {
        console.log(`PASS: ${result}`);
    }

    console.log(
        "\nALL 5 BACKUP RACE-CONDITION TESTS PASSED"
    );
} finally {
    await browser.close({
        silent: true,
    });
}
