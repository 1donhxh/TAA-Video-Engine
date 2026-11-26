import type { DynamicVideoConfig } from "@engine/types/scene";
import type { StudioProject } from "../types/project";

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

const supportedElements = new Set([
    "text",
    "counter",
    "mascot",
    "image",
    "shape",
    "credit-card",
    "bar-chart",
]);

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

            if (
                element.type === "image" &&
                (
                    typeof element.src !== "string" ||
                    !element.src.trim()
                )
            ) {
                throw new Error("Image source is missing.");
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

    if (file.size > 5 * 1024 * 1024) {
        throw new Error("JSON file exceeds the 5 MB limit.");
    }

    const content = await file.text();

    return importProjectFromJson(content);
}
