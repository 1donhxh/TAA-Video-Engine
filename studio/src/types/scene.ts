import type {
    SceneConfig,
} from "@engine/types/scene";

export type {
    SceneConfig,
    SceneElement,
    ElementPosition,
} from "@engine/types/scene";

export type CreateSceneOptions = {
    name?: string;
    durationInSeconds?: number;
    timingMode?: "auto" | "fixed";
};

export type SceneUpdate = Partial<
    Omit<SceneConfig, "id">
>;

export type SceneMoveDirection =
    | "up"
    | "down";

export type SceneSelection = {
    projectId: string;
    sceneId: string;
};