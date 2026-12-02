
import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({
    configFile: false,
    optimizeDeps: {
        noDiscovery: true,
        include: [],
    },
    server: {
        middlewareMode: true,
    },
    appType: "custom",
});

let passed = 0;

try {
    const {
        validateSvg,
        validateEmbeddedSvg,
    } = await server.ssrLoadModule(
        "/studio/src/utils/validateSvg.ts"
    );

    assert.equal(typeof globalThis.DOMParser, "undefined");

    const namespace = "http://www.w3.org/2000/svg";

    const wrap = (content, attributes = "") =>
        `<svg xmlns="${namespace}" viewBox="0 0 100 80" ${attributes}>${content}</svg>`;

    const valid = [
        {
            name: "Basic rectangle",
            source: wrap('<rect width="100" height="80" fill="#ffcc00"/>'),
            width: 100,
            height: 80,
        },
        {
            name: "Explicit dimensions",
            source: wrap("", 'width="120px" height="60px"'),
            width: 120,
            height: 60,
        },
        {
            name: "Inferred dimensions",
            source: wrap("", 'width="200"'),
            width: 200,
            height: 160,
        },
        {
            name: "Grouped vector path",
            source: wrap(
                '<g transform="translate(10 10)"><path d="M0 0 L20 20" stroke="black"/></g>'
            ),
            width: 100,
            height: 80,
        },
    ];

    const invalid = [
        ["Script", wrap("<script/>")],
        ["Event handler", wrap("", 'onload="alert(1)"')],
        ["Foreign object", wrap("<foreignObject/>")],
        ["External image", wrap('<image href="https://example.com/a.png"/>')],
        ["Use element", wrap('<use href="#shape"/>')],
        ["Style element", wrap("<style/>")],
        ["Inline style", wrap('<rect style="fill:red"/>')],
        ["URL paint", wrap('<rect fill="url(#paint)"/>')],
        ["Data URL", wrap('<rect fill="data:image/png;base64,AAAA"/>')],
        ["DOCTYPE", "<!DOCTYPE svg>" + wrap("")],
        ["Entity", wrap("&amp;")],
        ["Processing instruction", "<?test value?>" + wrap("")],
        ["Animation", wrap("<animate/>")],
        ["Foreign namespace", wrap('<g xmlns="urn:foreign"/>')],
        ["Malformed XML", wrap("<g>")],
        ["Missing namespace", '<svg width="100" height="80"/>'],
        ["Oversized dimensions", wrap("", 'width="4097"')],
        ["Zero dimensions", wrap("", 'width="0"')],
        ["Duplicate attribute", wrap("", 'width="100" width="200"')],
        ["Nested SVG", wrap("<svg/>")],
        ["Excessive depth", wrap("<g>".repeat(65) + "</g>".repeat(65))],
        ["Excessive nodes", wrap("<rect/>".repeat(5001))],
        ["Oversized source", wrap(" ".repeat(1024 * 1024))],
        ["Text content", wrap("Unsupported text")],
        ["Multiple roots", wrap("") + wrap("")],
    ];

    function check(name, test) {
        test();
        passed++;
        console.log(`PASS: ${name}`);
    }

    for (const fixture of valid) {
        check(fixture.name, () => {
            assert.deepEqual(
                validateSvg(fixture.source),
                {
                    width: fixture.width,
                    height: fixture.height,
                }
            );
        });
    }

    for (const [name, source] of invalid) {
        check(`Reject ${name}`, () => {
            assert.throws(
                () => validateSvg(source),
                /Unsafe or unsupported SVG/
            );
        });
    }

    const source = valid[0].source;
    const bytes = Buffer.from(source, "utf8");
    const prefix = "data:image/svg+xml;base64,";
    const embedded = prefix + bytes.toString("base64");

    check("Valid embedded SVG", () => {
        validateEmbeddedSvg(
            embedded,
            bytes.length,
            100,
            80
        );
    });

    check("Reject incorrect declared width", () => {
        assert.throws(() =>
            validateEmbeddedSvg(
                embedded, bytes.length, 101, 80
            )
        );
    });

    check("Reject incorrect declared height", () => {
        assert.throws(() =>
            validateEmbeddedSvg(
                embedded, bytes.length, 100, 81
            )
        );
    });

    check("Reject incorrect declared size", () => {
        assert.throws(() =>
            validateEmbeddedSvg(
                embedded, bytes.length + 1, 100, 80
            )
        );
    });

    check("Reject incorrect MIME type", () => {
        assert.throws(() =>
            validateEmbeddedSvg(
                embedded.replace("image/svg+xml", "image/png"),
                bytes.length,
                100,
                80
            )
        );
    });

    check("Reject invalid UTF-8", () => {
        assert.throws(() =>
            validateEmbeddedSvg(
                prefix + Buffer.from([255, 254, 255]).toString("base64"),
                3,
                100,
                80
            )
        );
    });

    check("Reject unsafe embedded SVG", () => {
        const unsafe = Buffer.from(
            wrap("<script/>"),
            "utf8"
        );

        assert.throws(() =>
            validateEmbeddedSvg(
                prefix + unsafe.toString("base64"),
                unsafe.length,
                100,
                80
            )
        );
    });

    check("Reject malformed base64", () => {
        assert.throws(() =>
            validateEmbeddedSvg(
                prefix + "!!!!",
                3,
                100,
                80
            )
        );
    });

    const { spawnSync } = await import("node:child_process");

    const fixtures = [
        ...valid.map((fixture) => ({
            ...fixture,
            accepted: true,
        })),
        ...invalid.map(([name, source]) => ({
            name,
            source,
            accepted: false,
        })),
    ];

    const pythonCode = `
import json
import sys

from scripts.pipeline.svg_validator import validate_svg

fixtures = json.load(sys.stdin)
passed = 0

for fixture in fixtures:
    try:
        dimensions = validate_svg(fixture["source"])
    except ValueError:
        if fixture["accepted"]:
            raise AssertionError(fixture["name"])
    else:
        if not fixture["accepted"]:
            raise AssertionError(fixture["name"])

        expected = (fixture["width"], fixture["height"])

        if dimensions != expected:
            raise AssertionError(fixture["name"])

    passed += 1
    print("PASS: Python parity - " + fixture["name"])

print(f"{passed}/{len(fixtures)} Python parity checks passed.")
`;

    const python = spawnSync(
        "python",
        ["-c", pythonCode],
        {
            input: JSON.stringify(fixtures),
            encoding: "utf8",
            timeout: 30000,
            maxBuffer: 4 * 1024 * 1024,
        }
    );

    if (python.error) throw python.error;

    console.log(python.stdout);

    assert.equal(
        python.status,
        0,
        python.stderr
    );

    console.log(`\n${passed}/37 Node SVG security checks passed.`);
    assert.equal(passed, 37);
} finally {
    await server.close();
}
