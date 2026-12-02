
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
        const { validateSvg } = await import(
            "/src/utils/validateSvg.ts"
        );

        const { readSvgAsset } = await import(
            "/src/utils/readSvgAsset.ts"
        );

        const namespace =
            "http://www.w3.org/2000/svg";

        const wrap = (content, attributes = "") =>
            `<svg xmlns="${namespace}" ` +
            `viewBox="0 0 100 80" ${attributes}>` +
            `${content}</svg>`;

        const results = [];

        async function check(name, test) {
            try {
                await test();

                results.push({
                    name,
                    passed: true,
                });
            } catch (error) {
                results.push({
                    name,
                    passed: false,
                    error: String(error),
                });
            }
        }

        function expect(condition, message) {
            if (!condition) {
                throw new Error(message);
            }
        }

        function expectRejected(source) {
            let rejected = false;

            try {
                validateSvg(source);
            } catch {
                rejected = true;
            }

            expect(
                rejected,
                "Unsafe SVG was accepted."
            );
        }

        const valid = wrap(
            '<rect x="0" y="0" width="100" ' +
            'height="80" fill="#FBBF24"/>'
        );

        await check("Valid rectangle", () => {
            const dimensions = validateSvg(valid);

            expect(
                dimensions.width === 100 &&
                dimensions.height === 80,
                "Incorrect dimensions."
            );
        });

        await check("Explicit dimensions", () => {
            const dimensions = validateSvg(
                `<svg xmlns="${namespace}" ` +
                'width="120px" height="60px">' +
                '<circle cx="30" cy="30" r="20"/>' +
                "</svg>"
            );

            expect(
                dimensions.width === 120 &&
                dimensions.height === 60,
                "Incorrect explicit dimensions."
            );
        });

        await check("Groups and transformations", () => {
            validateSvg(wrap(
                '<g transform="translate(10 10)">' +
                '<path d="M0 0 L20 20" ' +
                'stroke="black" fill="none"/>' +
                "</g>"
            ));
        });

        await check("Aspect ratio inference", () => {
            const dimensions = validateSvg(
                wrap("<rect width=\"10\" height=\"10\"/>",
                    'width="200"')
            );

            expect(
                dimensions.width === 200 &&
                dimensions.height === 160,
                "Incorrect inferred dimensions."
            );
        });

        const invalidCases = [
            [
                "Script",
                wrap("<script>alert(1)</script>"),
            ],
            [
                "Event handler",
                wrap('<rect onload="alert(1)"/>'),
            ],
            [
                "Foreign object",
                wrap("<foreignObject/>"),
            ],
            [
                "External image",
                wrap('<image href="https://example.com/a.png"/>'),
            ],
            [
                "External use",
                wrap('<use href="https://example.com/a.svg"/>'),
            ],
            [
                "Style element",
                wrap("<style>rect {fill:red}</style>"),
            ],
            [
                "Inline CSS",
                wrap('<rect style="fill:red"/>'),
            ],
            [
                "URL paint",
                wrap('<rect fill="url(https://example.com/a)"/>'),
            ],
            [
                "Embedded data URL",
                wrap('<rect fill="url(data:image/png;base64,AA==)"/>'),
            ],
            [
                "DOCTYPE",
                "<!DOCTYPE svg>" + valid,
            ],
            [
                "XML entity",
                wrap('<rect fill="&#114;ed"/>'),
            ],
            [
                "Processing instruction",
                '<?xml-stylesheet href="external.css"?>' + valid,
            ],
            [
                "Animation",
                wrap('<animate attributeName="x"/>'),
            ],
            [
                "Foreign namespace",
                wrap('<g xmlns="https://example.com"/>'),
            ],
            [
                "Malformed XML",
                wrap("<rect>"),
            ],
            [
                "Missing namespace",
                '<svg viewBox="0 0 100 80"/>',
            ],
            [
                "Oversized dimensions",
                wrap("", 'width="4097" height="80"'),
            ],
            [
                "Zero dimensions",
                wrap("", 'width="0" height="80"'),
            ],
            [
                "Invalid viewBox",
                `<svg xmlns="${namespace}" viewBox="0 0 -1 80"/>`,
            ],
            [
                "Nested SVG",
                wrap("<svg/>"),
            ],
            [
                "Excessive nesting",
                wrap(
                    "<g>".repeat(65) +
                    "</g>".repeat(65)
                ),
            ],
            [
                "Excessive node count",
                wrap("<rect/>".repeat(5001)),
            ],
            [
                "Oversized source",
                wrap(" ".repeat(1024 * 1024)),
            ],
            [
                "Unsupported text",
                wrap("Unexpected content"),
            ],
        ];

        for (const [name, source] of invalidCases) {
            await check(name, () => {
                expectRejected(source);
            });
        }

        async function expectFileRejected(file) {
            let rejected = false;

            try {
                await readSvgAsset(file);
            } catch {
                rejected = true;
            }

            expect(
                rejected,
                "Invalid SVG file was accepted."
            );
        }

        await check("Valid SVG file import", async () => {
            const file = new File(
                [valid],
                "valid.svg",
                { type: "image/svg+xml" }
            );

            const asset = await readSvgAsset(file);

            expect(asset.type === "svg", "Wrong asset type.");

            expect(
                asset.mimeType === "image/svg+xml",
                "Wrong MIME type."
            );

            expect(
                asset.width === 100 &&
                asset.height === 80,
                "Incorrect asset dimensions."
            );

            expect(
                asset.sizeBytes === file.size,
                "Incorrect asset size."
            );

            expect(
                asset.src.startsWith(
                    "data:image/svg+xml;base64,"
                ),
                "Incorrect embedded source."
            );

            expect(
                atob(asset.src.split(",")[1]) === valid,
                "Source was not preserved."
            );
        });

        await check("Unsafe SVG file import", async () => {
            await expectFileRejected(new File(
                [wrap("<script>alert(1)</script>")],
                "unsafe.svg",
                { type: "image/svg+xml" }
            ));
        });

        await check("Incorrect MIME type", async () => {
            await expectFileRejected(new File(
                [valid],
                "wrong.svg",
                { type: "image/png" }
            ));
        });

        await check("Empty SVG file", async () => {
            await expectFileRejected(new File(
                [],
                "empty.svg",
                { type: "image/svg+xml" }
            ));
        });

        await check("Invalid UTF-8", async () => {
            await expectFileRejected(new File(
                [new Uint8Array([255, 254, 255])],
                "invalid.svg",
                { type: "image/svg+xml" }
            ));
        });

        await check("Oversized SVG file", async () => {
            await expectFileRejected(new File(
                [new Uint8Array(1024 * 1024 + 1)],
                "large.svg",
                { type: "image/svg+xml" }
            ));
        });

        return results;
    });

    for (const result of results) {
        console.log(
            `${result.passed ? "PASS" : "FAIL"}: ` +
            result.name
        );

        if (result.error) {
            console.error(result.error);
        }
    }

    const passed = results.filter(
        (result) => result.passed
    ).length;

    console.log(
        `\nSVG security: ${passed}/${results.length} passed`
    );

    assert.equal(
        passed,
        results.length,
        "SVG security acceptance failed."
    );
} finally {
    await browser.close({ silent: true });
}
