import type {
    SceneConfig,
} from "@engine/types/scene";

import type {
    CreateSceneOptions,
} from "../types/scene";

export const SCENE_LIMITS = {
    minimumDuration: 1,
    maximumDuration: 60,
    defaultDuration: 5,
    maximumNameLength: 80,
} as const;

export function validateSceneName(
    name: string
): string {
    const trimmed = name.trim();

    if (!trimmed) {
        throw new Error(
            "Scene name cannot be empty."
        );
    }

    if (
        trimmed.length >
        SCENE_LIMITS.maximumNameLength
    ) {
        throw new Error(
            "Scene name is too long."
        );
    }

    return trimmed;
}

export function validateSceneDuration(
    duration: number
): number {
    if (
        !Number.isFinite(duration) ||
        duration < SCENE_LIMITS.minimumDuration ||
        duration > SCENE_LIMITS.maximumDuration
    ) {
        throw new Error(
            "Scene duration must be between 1 and 60 seconds."
        );
    }

    return duration;
}

export function getNextSceneName(
    scenes: SceneConfig[]
): string {
    const names = new Set(
        scenes.map((scene) =>
            scene.name.toLowerCase()
        )
    );

    let number = 1;

    while (
        names.has(`scene ${number}`)
    ) {
        number++;
    }

    return `Scene ${number}`;
}

export function createScene(
    scenes: SceneConfig[],
    options: CreateSceneOptions = {}
): SceneConfig {
    return {
        id: `scene-${crypto.randomUUID()}`,

        name: validateSceneName(
            options.name ??
            getNextSceneName(scenes)
        ),

        durationInSeconds:
            validateSceneDuration(
                options.durationInSeconds ??
                SCENE_LIMITS.defaultDuration
            ),

        timingMode:
            options.timingMode ?? "fixed",

        elements: [],

        narration: "",
    };
}

export function cloneScene(
    scene: SceneConfig
): SceneConfig {
    const duplicate = structuredClone(scene);

    duplicate.id =
        `scene-${crypto.randomUUID()}`;

    duplicate.name =
        `${scene.name.slice(
            0,
            SCENE_LIMITS.maximumNameLength - 7
        )} (Copy)`;

    duplicate.elements =
        duplicate.elements.map((element) => ({
            ...element,

            id: `element-${crypto.randomUUID()}`,
        }));

    if (duplicate.soundEffects) {
        duplicate.soundEffects =
            duplicate.soundEffects.map(
                (effect) => ({
                    ...effect,

                    id: `sfx-${crypto.randomUUID()}`,
                })
            );
    }

    return duplicate;
}

export function getTotalSceneDuration(
    scenes: SceneConfig[]
): number {
    return scenes.reduce(
        (total, scene) =>
            total + scene.durationInSeconds,
        0
    );
}

export function getSceneStartTime(
    scenes: SceneConfig[],
    sceneId: string
): number {
    let elapsed = 0;

    for (const scene of scenes) {
        if (scene.id === sceneId) {
            return elapsed;
        }

        elapsed += scene.durationInSeconds;
    }

    throw new Error("Scene not found.");
}

export function getSceneById(
    scenes: SceneConfig[],
    sceneId: string
): SceneConfig | undefined {
    return scenes.find(
        (scene) => scene.id === sceneId
    );
}