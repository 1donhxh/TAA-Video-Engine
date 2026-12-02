
import { SaxesParser } from "saxes";

import {
    MEDIA_ASSET_LIMITS,
} from "../../../src/config/mediaAssets";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const XMLNS_NAMESPACE = "http://www.w3.org/2000/xmlns/";

const ALLOWED_ELEMENTS = new Set([
    "svg",
    "g",
    "path",
    "rect",
    "circle",
    "ellipse",
    "line",
    "polyline",
    "polygon",
]);

const ALLOWED_ATTRIBUTES = new Set([
    "xmlns",
    "width",
    "height",
    "viewBox",
    "preserveAspectRatio",
    "x",
    "y",
    "x1",
    "y1",
    "x2",
    "y2",
    "cx",
    "cy",
    "r",
    "rx",
    "ry",
    "d",
    "points",
    "fill",
    "fill-opacity",
    "fill-rule",
    "stroke",
    "stroke-width",
    "stroke-opacity",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-miterlimit",
    "stroke-dasharray",
    "stroke-dashoffset",
    "opacity",
    "transform",
    "vector-effect",
]);

const MAXIMUM_NODES = 5000;
const MAXIMUM_DEPTH = 64;

export type SvgDimensions = {
    width: number;
    height: number;
};

function reject(message: string): never {
    throw new Error(
        `Unsafe or unsupported SVG: ${message}`
    );
}

function readDimension(
    value: string | undefined
): number | undefined {
    if (value === undefined) return undefined;

    if (!/^\d+(?:\.\d+)?(?:px)?$/.test(value.trim())) {
        reject(
            "Dimensions must use positive pixel values."
        );
    }

    const number = Number(
        value.trim().replace(/px$/, "")
    );

    if (!Number.isFinite(number) || number <= 0) {
        reject("Invalid dimensions.");
    }

    return number;
}

function validatePaint(value: string): void {
    const paint = value.trim();

    const valid =
        /^(?:none|transparent|currentColor)$/i.test(paint) ||
        /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(paint) ||
        /^[a-zA-Z]+$/.test(paint) ||
        /^rgba?\([\d.,%\s]+\)$/i.test(paint);

    if (!valid) {
        reject("Unsupported paint value.");
    }
}

export function validateSvg(
    source: string
): SvgDimensions {
    const bytes = new TextEncoder().encode(source);

    if (
        bytes.length === 0 ||
        bytes.length > MEDIA_ASSET_LIMITS.svg
    ) {
        reject("File must be between 1 byte and 1 MiB.");
    }

    if (
        /<!|<\?|&|[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(
            source
        )
    ) {
        reject(
            "Declarations, entities and control characters are not supported."
        );
    }

    let count = 0;
    let depth = 0;
    let rootSeen = false;

    let widthValue: string | undefined;
    let heightValue: string | undefined;
    let viewBoxValue: string | undefined;

    const parser = new SaxesParser({
        xmlns: true,
        fragment: false,
    });

    parser.on("error", (error) => {
        reject(`Invalid XML: ${error.message}`);
    });

    parser.on("doctype", () => {
        reject("DOCTYPE is not supported.");
    });

    parser.on("processinginstruction", () => {
        reject("Processing instructions are not supported.");
    });

    parser.on("comment", () => {
        reject("Comments are not supported.");
    });

    parser.on("cdata", () => {
        reject("CDATA is not supported.");
    });

    parser.on("text", (value) => {
        if (value.trim()) {
            reject("Unsupported SVG text content.");
        }
    });

    parser.on("opentag", (tag) => {
        depth++;
        count++;

        if (
            count > MAXIMUM_NODES ||
            depth > MAXIMUM_DEPTH
        ) {
            reject("Graphic complexity limit exceeded.");
        }

        if (
            tag.uri !== SVG_NAMESPACE ||
            tag.prefix !== "" ||
            !ALLOWED_ELEMENTS.has(tag.local)
        ) {
            reject(
                `Element "${tag.name}" is not allowed.`
            );
        }

        const isRoot = depth === 1;

        if (isRoot) {
            if (rootSeen || tag.local !== "svg") {
                reject("A valid SVG root is required.");
            }

            rootSeen = true;
        } else if (tag.local === "svg") {
            reject(
                "Nested SVG documents are not supported."
            );
        }

        for (
            const attribute of Object.values(tag.attributes)
        ) {
            const name = attribute.name;
            const value = attribute.value;

            if (!ALLOWED_ATTRIBUTES.has(name)) {
                reject(
                    `Attribute "${name}" is not allowed.`
                );
            }

            if (name === "xmlns") {
                if (
                    !isRoot ||
                    value !== SVG_NAMESPACE ||
                    attribute.uri !== XMLNS_NAMESPACE
                ) {
                    reject("Invalid namespace declaration.");
                }

                continue;
            }

            if (
                attribute.uri !== "" ||
                attribute.prefix !== ""
            ) {
                reject(
                    "Namespaced attributes are not supported."
                );
            }

            if (
                /url\s*\(|javascript\s*:|data\s*:|https?\s*:|[\\;{}]/i.test(
                    value
                )
            ) {
                reject(
                    "External or executable references are not allowed."
                );
            }

            if (name === "fill" || name === "stroke") {
                validatePaint(value);
            }

            if (isRoot) {
                if (name === "width") {
                    widthValue = value;
                }

                if (name === "height") {
                    heightValue = value;
                }

                if (name === "viewBox") {
                    viewBoxValue = value;
                }
            }
        }
    });

    parser.on("closetag", () => {
        depth--;
    });

    parser.write(source).close();

    if (!rootSeen || depth !== 0) {
        reject("Invalid SVG document.");
    }

    let width = readDimension(widthValue);
    let height = readDimension(heightValue);

    if (viewBoxValue !== undefined) {
        const parts = viewBoxValue
            .trim()
            .split(/[\s,]+/);

        if (
            parts.length !== 4 ||
            parts.some(
                (part) =>
                    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(part)
            )
        ) {
            reject("Invalid viewBox.");
        }

        const values = parts.map(Number);

        if (
            values.some(
                (value) => !Number.isFinite(value)
            ) ||
            values[2] <= 0 ||
            values[3] <= 0
        ) {
            reject("Invalid viewBox.");
        }

        if (
            width === undefined &&
            height === undefined
        ) {
            width = values[2];
            height = values[3];
        } else if (
            width === undefined &&
            height !== undefined
        ) {
            width = height * values[2] / values[3];
        } else if (
            height === undefined &&
            width !== undefined
        ) {
            height = width * values[3] / values[2];
        }
    }

    if (
        width === undefined ||
        height === undefined
    ) {
        reject(
            "Explicit dimensions or a viewBox are required."
        );
    }

    width = Math.ceil(width);
    height = Math.ceil(height);

    if (
        !Number.isSafeInteger(width) ||
        !Number.isSafeInteger(height) ||
        width <= 0 ||
        height <= 0 ||
        width > MEDIA_ASSET_LIMITS.maximumDimension ||
        height > MEDIA_ASSET_LIMITS.maximumDimension ||
        width * height > MEDIA_ASSET_LIMITS.maximumPixels
    ) {
        reject(
            "Graphic dimensions exceed supported limits."
        );
    }

    return { width, height };
}

export function validateEmbeddedSvg(
    src: string,
    sizeBytes: number,
    expectedWidth: number,
    expectedHeight: number
): void {
    const prefix = "data:image/svg+xml;base64,";

    if (
        !Number.isSafeInteger(sizeBytes) ||
        sizeBytes <= 0 ||
        sizeBytes > MEDIA_ASSET_LIMITS.svg
    ) {
        reject("Invalid embedded SVG size.");
    }

    if (
        typeof src !== "string" ||
        !src.startsWith(prefix)
    ) {
        reject("Invalid embedded SVG source.");
    }

    const payload = src.slice(prefix.length);

    if (
        payload.length !==
        4 * Math.ceil(sizeBytes / 3)
    ) {
        reject("Invalid SVG encoding length.");
    }

    let binary: string;

    try {
        binary = atob(payload);
    } catch {
        reject("Invalid SVG base64 encoding.");
    }

    if (
        binary.length !== sizeBytes ||
        btoa(binary) !== payload
    ) {
        reject("SVG size or encoding mismatch.");
    }

    const bytes = Uint8Array.from(
        binary,
        (character) => character.charCodeAt(0)
    );

    let source: string;

    try {
        source = new TextDecoder("utf-8", {
            fatal: true,
        }).decode(bytes);
    } catch {
        reject("Invalid SVG UTF-8 encoding.");
    }

    const dimensions = validateSvg(source);

    if (
        dimensions.width !== expectedWidth ||
        dimensions.height !== expectedHeight
    ) {
        reject("Declared SVG dimensions do not match its source.");
    }
}
