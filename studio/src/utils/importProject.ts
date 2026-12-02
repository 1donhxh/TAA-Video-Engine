import type { DynamicVideoConfig } from "@engine/types/scene";
import type { StudioProject } from "../types/project";
import {
    validateProjectMedia,
    validateImageReference,
} from "./validateProjectMedia";

export function isObject(
    value: unknown
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

function isPositiveNumber(value: unknown): value is number {
    return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0
    );
}

function isPositiveInteger(value: unknown): value is number {
    return (
        isPositiveNumber(value) &&
        Number.isSafeInteger(value)
    );
}

import { getVideoClipTiming } from "../../../src/engine/videoClipTiming";

const supportedElements = new Set([
    "video",
    "text",
    "counter",
    "mascot",
    "image",
    "shape",
    "credit-card",
    "bar-chart",
    "pie-chart",
    "line-chart",
    "progress-bar",
]);

function validateDataElement(element: Record<string, unknown>): void {
    const type = element.type;

    if (type !== "pie-chart" &&
        type !== "line-chart" &&
        type !== "progress-bar") return;

    function fail(field: string): never {
        throw new Error(`Invalid ${field} for ${type} (${element.id}).`);
    }

    function numeric(
        value: unknown,
        min: number,
        max: number,
        integer = false
    ): boolean {
        return typeof value === "number" &&
            Number.isFinite(value) &&
            value >= min &&
            value <= max &&
            (!integer || Number.isSafeInteger(value));
    }

    function numberField(
        field: string,
        min: number,
        max: number,
        integer = false,
        required = false
    ): void {
        if (element[field] === undefined && !required) return;

        if (!numeric(element[field], min, max, integer)) {
            fail(field);
        }
    }

    function strings(fields: string[]): void {
        for (const field of fields) {
            if (element[field] !== undefined &&
                typeof element[field] !== "string") {
                fail(field);
            }
        }
    }

    function booleans(fields: string[]): void {
        for (const field of fields) {
            if (element[field] !== undefined &&
                typeof element[field] !== "boolean") {
                fail(field);
            }
        }
    }

    function validColor(value: unknown): boolean {
        return typeof value === "string" &&
            /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value);
    }

    function colors(fields: string[]): void {
        for (const field of fields) {
            if (element[field] !== undefined &&
                !validColor(element[field])) {
                fail(field);
            }
        }
    }

    numberField("duration", 1, 3600, true);

    const minSize = type === "progress-bar" ? 1 : 150;

    numberField("width", minSize, 4096);
    numberField("height", minSize, 4096);

    if (type === "progress-bar") {
        numberField("value", 0, 100, false, true);
        numberField("from", 0, 100);
        numberField("decimals", 0, 2, true);
        numberField("fontSize", 1, 300);
        numberField("borderRadius", 0, 999);

        strings(["label"]);
        colors(["color", "trackColor", "textColor"]);
        booleans(["showValue"]);

        return;
    }

    const data = element.data;

    if (!Array.isArray(data) ||
        data.length < 1 ||
        data.length > 8) {
        fail("data");
    }

    let hasPositiveValue = false;

    for (const item of data) {
        if (!isObject(item)) fail("data item");

        if (typeof item.label !== "string") {
            fail("data label");
        }

        const minimum = type === "pie-chart" ? 0 : -1e9;

        if (!numeric(item.value, minimum, 1e9)) {
            fail("data value");
        }

        if (typeof item.value === "number" &&
            item.value > 0) {
            hasPositiveValue = true;
        }

        if (type === "pie-chart" &&
            item.color !== undefined &&
            !validColor(item.color)) {
            fail("segment color");
        }
    }

    strings(["title"]);
    colors(["backgroundColor", "textColor"]);
    booleans(["showLabels"]);

    if (type === "pie-chart") {
        if (!hasPositiveValue) fail("pie chart total");

        numberField("innerRadius", 0, 0.8);
        booleans(["showLegend", "showPercentages"]);
    } else {
        numberField("strokeWidth", 1, 20);
        colors(["color"]);
        strings(["prefix", "suffix"]);
        booleans(["showPoints", "showGrid", "showValues"]);
    }
}

export function validateImportedConfig(
    data: unknown
): asserts data is DynamicVideoConfig {
    if (!isObject(data)) {
        throw new Error("Invalid video configuration.");
    }

    if (
        typeof data.id !== "string" ||
        !data.id.trim()
    ) {
        throw new Error("Video ID is missing.");
    }

    if (
        typeof data.title !== "string" ||
        !data.title.trim()
    ) {
        throw new Error("Video title is missing.");
    }

    if (
        typeof data.version !== "string" ||
        !data.version.trim()
    ) {
        throw new Error("Video version is missing.");
    }

    if (!isObject(data.settings)) {
        throw new Error("Video settings are missing.");
    }

    const settings = data.settings;
    const music = isObject(settings.audio) ? settings.audio.music : undefined;
    if (isObject(music)) {
        if (typeof music.src === "string" && /^data:/i.test(music.src) &&
            !/^data:audio\/(mpeg|wav|mp4|ogg|aac|webm);base64,[A-Za-z0-9+/]+={0,2}$/.test(music.src)) {
            throw new Error("Invalid imported music.");
        }
        if (music.durationInSeconds !== undefined && (typeof music.durationInSeconds !== "number" ||
            !Number.isFinite(music.durationInSeconds) || music.durationInSeconds <= 0)) {
            throw new Error("Invalid music duration.");
        }
    }

    if (
        !isPositiveInteger(settings.width) ||
        !isPositiveInteger(settings.height) ||
        settings.width % 2 !== 0 ||
        settings.height % 2 !== 0
    ) {
        throw new Error("Invalid video dimensions.");
    }

    if (!isPositiveInteger(settings.fps)) {
        throw new Error("Invalid frame rate.");
    }

    if (
        !isObject(settings.background) ||
        !["grid", "solid"].includes(
            String(settings.background.type)
        ) ||
        typeof settings.background.color !== "string"
    ) {
        throw new Error("Invalid video background.");
    }

    if (
        !Array.isArray(data.scenes) ||
        data.scenes.length === 0
    ) {
        throw new Error(
            "The project must contain at least one scene."
        );
    }

    const mediaAssets = validateProjectMedia(data.assets);

    const sceneIds = new Set<string>();

    for (const scene of data.scenes) {
        if (!isObject(scene)) {
            throw new Error("Invalid scene.");
        }

        if (
            typeof scene.id !== "string" ||
            !scene.id.trim()
        ) {
            throw new Error("Scene ID is missing.");
        }

        if (sceneIds.has(scene.id)) {
            throw new Error(
                `Duplicate scene ID: ${scene.id}`
            );
        }

        sceneIds.add(scene.id);

        if (
            typeof scene.name !== "string" ||
            !scene.name.trim()
        ) {
            throw new Error("Scene name is missing.");
        }

        if (!isPositiveNumber(scene.durationInSeconds)) {
            throw new Error(
                `Invalid duration in ${scene.name}.`
            );
        }

        if (
            scene.narration !== undefined &&
            typeof scene.narration !== "string"
        ) {
            throw new Error(
                `Invalid narration in ${scene.name}.`
            );
        }

        if (!Array.isArray(scene.elements)) {
            throw new Error(
                `Elements are missing in ${scene.name}.`
            );
        }

        const elementIds = new Set<string>();

        if (scene.recordedNarration !== undefined) {
            const recording = scene.recordedNarration;
            if (!isObject(recording) || typeof recording.name !== "string" ||
                typeof recording.src !== "string" ||
                !/^data:audio\/(mpeg|wav|mp4|ogg|aac|webm);base64,[A-Za-z0-9+/]+={0,2}$/.test(recording.src) ||
                typeof recording.durationInSeconds !== "number" ||
                !Number.isFinite(recording.durationInSeconds) || recording.durationInSeconds <= 0) {
                throw new Error("Invalid recorded narration.");
            }
            const { trimIn, trimOut, durationInSeconds } = recording;
            if ((trimIn !== undefined && (typeof trimIn !== "number" || !Number.isFinite(trimIn) ||
                    trimIn < 0 || trimIn >= durationInSeconds)) ||
                (trimOut !== undefined && (typeof trimOut !== "number" || !Number.isFinite(trimOut) ||
                    trimOut <= (typeof trimIn === "number" ? trimIn : 0) || trimOut > durationInSeconds))) {
                throw new Error("Invalid recorded narration trim.");
            }
            if (recording.captions !== undefined && (!Array.isArray(recording.captions) ||
                recording.captions.some((cue: unknown) => !isObject(cue) ||
                    typeof cue.start !== "number" || !Number.isFinite(cue.start) || cue.start < 0 ||
                    typeof cue.end !== "number" || !Number.isFinite(cue.end) || cue.end <= cue.start ||
                    typeof cue.text !== "string" || !cue.text.trim()))) {
                throw new Error("Invalid recorded narration captions.");
            }
        }

        for (const element of scene.elements) {
            if (!isObject(element)) {
                throw new Error("Invalid scene element.");
            }

            if (
                typeof element.id !== "string" ||
                !element.id.trim()
            ) {
                throw new Error("Element ID is missing.");
            }

            if (elementIds.has(element.id)) {
                throw new Error(
                    `Duplicate element ID: ${element.id}`
                );
            }

            elementIds.add(element.id);

            if (
                typeof element.type !== "string" ||
                !supportedElements.has(element.type)
            ) {
                throw new Error(
                    `Unsupported element type: ${String(
                        element.type
                    )}`
                );
            }

            validateDataElement(element);

            if (element.animationOffset !== undefined && (
                typeof element.animationOffset !== "number" ||
                !Number.isSafeInteger(element.animationOffset) ||
                element.animationOffset < 0
            )) {
                throw new Error(`Invalid animation offset for ${element.id}.`);
            }

            if (element.end !== undefined && (
                typeof element.end !== "number" ||
                !Number.isSafeInteger(element.end) ||
                element.end <= (typeof element.start === "number" ? element.start : 0)
            )) {
                throw new Error(`Invalid end frame for ${element.id}.`);
            }

            if (element.transform !== undefined && (
                !isObject(element.transform) ||
                typeof element.transform.scale !== "number" ||
                !Number.isFinite(element.transform.scale) ||
                element.transform.scale <= 0 ||
                typeof element.transform.rotation !== "number" ||
                !Number.isFinite(element.transform.rotation)
            )) {
                throw new Error(`Invalid transform for ${element.id}.`);
            }

            if (!isObject(element.position)) {
                throw new Error(
                    `Position missing for ${element.id}.`
                );
            }

            const { x, y } = element.position;

            if (
                typeof x !== "number" ||
                typeof y !== "number" ||
                !Number.isFinite(x) ||
                !Number.isFinite(y) ||
                x < 0 ||
                x > 100 ||
                y < 0 ||
                y > 100
            ) {
                throw new Error(
                    `Invalid position for ${element.id}.`
                );
            }

            if (
                element.type === "text" &&
                typeof element.text !== "string"
            ) {
                throw new Error("Text content is missing.");
            }

            if (
                element.type === "counter" &&
                (
                    typeof element.to !== "number" ||
                    !Number.isFinite(element.to)
                )
            ) {
                throw new Error("Invalid counter value.");
            }

            if (element.type === "image") {
                validateImageReference(element, mediaAssets);
            } else if (element.type === "video") {
                const asset = typeof element.assetId === "string" ? mediaAssets.get(element.assetId) : undefined;
                if (asset?.type !== "video" || "src" in element) throw new Error("Invalid video asset reference.");
                getVideoClipTiming(element, asset.durationInSeconds, Number(data.settings.fps), 1);
            } else if ("assetId" in element) {
                throw new Error(
                    `Unsupported media reference for ${element.id}.`
                );
            }
        }
    }
}

export function importProjectFromJson(
    json: string
): StudioProject {
    let data: unknown;

    try {
        data = JSON.parse(json.replace(/^\uFEFF/, ""));
    } catch {
        throw new Error("The file contains invalid JSON.");
    }

    validateImportedConfig(data);

    const config = structuredClone(data);

    const id = `taa-${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    config.id = id;

    return {
        id,
        name: config.title,
        description: "Imported video configuration",
        createdAt: now,
        updatedAt: now,
        status: "draft",
        thumbnail: null,
        config,
    };
}

export async function importProjectFromFile(
    file: File
): Promise<StudioProject> {
    if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error("Please select a JSON file.");
    }

    if (file.size > 128 * 1024 * 1024) {
        throw new Error("JSON file exceeds the 128 MiB limit.");
    }

    const content = await file.text();

    const project = importProjectFromJson(content);

    const { validateImportedMedia } =
        await import("./validateImportedMedia");

    await validateImportedMedia(project.config);

    return project;
}
