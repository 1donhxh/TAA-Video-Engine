import type {
    StudioProject,
    CreateProjectOptions,
} from "../types/project";

import type { SceneConfig } from "@engine/types/scene";

export function createDefaultScene(): SceneConfig {
    return {
        id: `scene-${crypto.randomUUID()}`,
        name: "Scene 1",
        durationInSeconds: 5,
        timingMode: "fixed",
        elements: [],
        narration: "",
    };
}

export function createProject(
    options: CreateProjectOptions
): StudioProject {
    const name = options.name.trim();

    if (!name) {
        throw new Error("Project name is required.");
    }

    const width = options.width ?? 720;
    const height = options.height ?? 1280;
    const fps = options.fps ?? 30;

    if (
        !Number.isSafeInteger(width) ||
        !Number.isSafeInteger(height) ||
        width <= 0 ||
        height <= 0 ||
        width % 2 !== 0 ||
        height % 2 !== 0
    ) {
        throw new Error(
            "Video dimensions must be positive even integers."
        );
    }

    if (!Number.isSafeInteger(fps) || fps <= 0) {
        throw new Error(
            "Frame rate must be a positive integer."
        );
    }

    const id = `taa-${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    return {
        id,
        name,
        description: options.description?.trim() ?? "",
        createdAt: now,
        updatedAt: now,
        status: "draft",
        thumbnail: null,

        config: {
            id,
            title: name,
            version: "1.0.0",

            settings: {
                width,
                height,
                fps,

                background: {
                    type: "grid",
                    color: "#EDEEF1",
                    gridColor: "#B8BEC8",
                    gridSize: 40,
                    opacity: 0.35,
                },

                captions: {
                    enabled: true,
                    bottom: 120,
                    fontSize: 38,
                    maxWords: 4,
                    color: "#222222",
                    highlightColor: "#D49B00",
                },

                audio: {
                    narration: {
                        enabled: true,
                        volume: 1,
                    },

                    music: {
                        enabled: false,
                        volume: 0.12,
                        duckingEnabled: true,
                        duckingVolume: 0.05,
                        fadeInSeconds: 1.5,
                        fadeOutSeconds: 2,
                        loop: true,
                    },

                    soundEffects: {
                        enabled: true,
                        volume: 0.25,
                    },
                },
            },

            scenes: [createDefaultScene()],
        },
    };
}

export function getProjectDuration(
    project: StudioProject
): number {
    return project.config.scenes.reduce(
        (total, scene) =>
            total + scene.durationInSeconds,
        0
    );
}

export function getProjectSceneCount(
    project: StudioProject
): number {
    return project.config.scenes.length;
}