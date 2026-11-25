import { create } from "zustand";

import { useProjectStore } from "./projectStore";

import {
    createScene,
    cloneScene,
} from "../utils/sceneUtils";

import type {
    SceneSelection,
    CreateSceneOptions,
    SceneMoveDirection,
} from "../types/scene";

type SceneStore = {
    selection: SceneSelection | null;

    selectScene: (
        projectId: string,
        sceneId: string
    ) => void;

    clearSelection: () => void;

    initializeSelection: (
        projectId: string
    ) => void;

    getSelectedSceneId: (
        projectId: string
    ) => string | null;

    addScene: (
        projectId: string,
        options?: CreateSceneOptions
    ) => string;

    duplicateScene: (
        projectId: string,
        sceneId: string
    ) => string;

    deleteScene: (
        projectId: string,
        sceneId: string
    ) => void;

    moveScene: (
        projectId: string,
        sceneId: string,
        direction: SceneMoveDirection
    ) => boolean;
};

export const useSceneStore = create<SceneStore>(
    (set, get) => ({
        selection: null,

        selectScene: (projectId, sceneId) => {
            const project =
                useProjectStore
                    .getState()
                    .projects.find(
                        (item) => item.id === projectId
                    );

            if (!project) {
                throw new Error("Project not found.");
            }

            const exists =
                project.config.scenes.some(
                    (scene) => scene.id === sceneId
                );

            if (!exists) {
                throw new Error("Scene not found.");
            }

            set({
                selection: {
                    projectId,
                    sceneId,
                },
            });
        },

        clearSelection: () => {
            set({ selection: null });
        },

        initializeSelection: (projectId) => {
            const project =
                useProjectStore
                    .getState()
                    .projects.find(
                        (item) => item.id === projectId
                    );

            const firstScene =
                project?.config.scenes[0];

            if (!firstScene) {
                set({ selection: null });
                return;
            }

            set({
                selection: {
                    projectId,
                    sceneId: firstScene.id,
                },
            });
        },

        getSelectedSceneId: (projectId) => {
            const { selection } = get();

            const project =
                useProjectStore
                    .getState()
                    .projects.find(
                        (item) => item.id === projectId
                    );

            if (!project) {
                return null;
            }

            if (
                selection?.projectId === projectId &&
                project.config.scenes.some(
                    (scene) =>
                        scene.id === selection.sceneId
                )
            ) {
                return selection.sceneId;
            }

            return (
                project.config.scenes[0]?.id ??
                null
            );
        },

        addScene: (projectId, options = {}) => {
            const projectStore =
                useProjectStore.getState();

            const project =
                projectStore.projects.find(
                    (item) => item.id === projectId
                );

            if (!project) {
                throw new Error("Project not found.");
            }

            const scene = createScene(
                project.config.scenes,
                options
            );

            projectStore.updateProjectConfig(
                projectId,
                {
                    ...project.config,
                    scenes: [
                        ...project.config.scenes,
                        scene,
                    ],
                }
            );

            set({
                selection: {
                    projectId,
                    sceneId: scene.id,
                },
            });

            return scene.id;
        },

        duplicateScene: (projectId, sceneId) => {
            const projectStore =
                useProjectStore.getState();

            const project =
                projectStore.projects.find(
                    (item) => item.id === projectId
                );

            if (!project) {
                throw new Error("Project not found.");
            }

            const sceneIndex =
                project.config.scenes.findIndex(
                    (scene) => scene.id === sceneId
                );

            if (sceneIndex === -1) {
                throw new Error("Scene not found.");
            }

            const duplicate = cloneScene(
                project.config.scenes[sceneIndex]
            );

            const updatedScenes = [
                ...project.config.scenes,
            ];

            updatedScenes.splice(
                sceneIndex + 1,
                0,
                duplicate
            );

            projectStore.updateProjectConfig(
                projectId,
                {
                    ...project.config,
                    scenes: updatedScenes,
                }
            );

            set({
                selection: {
                    projectId,
                    sceneId: duplicate.id,
                },
            });

            return duplicate.id;
        },

        deleteScene: (projectId, sceneId) => {
            const projectStore =
                useProjectStore.getState();

            const project =
                projectStore.projects.find(
                    (item) => item.id === projectId
                );

            if (!project) {
                throw new Error("Project not found.");
            }

            const scenes = project.config.scenes;

            const sceneIndex = scenes.findIndex(
                (scene) => scene.id === sceneId
            );

            if (sceneIndex === -1) {
                throw new Error("Scene not found.");
            }

            if (scenes.length <= 1) {
                throw new Error(
                    "A project must contain at least one scene."
                );
            }

            const selectedSceneId =
                get().getSelectedSceneId(projectId);

            const updatedScenes = scenes.filter(
                (scene) => scene.id !== sceneId
            );

            const nextSceneId =
                selectedSceneId === sceneId
                    ? updatedScenes[
                          Math.min(
                              sceneIndex,
                              updatedScenes.length - 1
                          )
                      ].id
                    : selectedSceneId ??
                      updatedScenes[0].id;

            projectStore.updateProjectConfig(
                projectId,
                {
                    ...project.config,
                    scenes: updatedScenes,
                }
            );

            set({
                selection: {
                    projectId,
                    sceneId: nextSceneId,
                },
            });
        },

        // Reorder a scene
        moveScene: (projectId, sceneId, direction) => {
            const projectStore =
                useProjectStore.getState();

            const project =
                projectStore.projects.find(
                    (item) => item.id === projectId
                );

            if (!project) {
                throw new Error("Project not found.");
            }

            if (
                direction !== "up" &&
                direction !== "down"
            ) {
                throw new Error(
                    "Invalid movement direction."
                );
            }

            const scenes = project.config.scenes;

            const currentIndex = scenes.findIndex(
                (scene) => scene.id === sceneId
            );

            if (currentIndex === -1) {
                throw new Error("Scene not found.");
            }

            const targetIndex =
                direction === "up"
                    ? currentIndex - 1
                    : currentIndex + 1;

            if (
                targetIndex < 0 ||
                targetIndex >= scenes.length
            ) {
                return false;
            }

            const selectedSceneId =
                get().getSelectedSceneId(projectId);

            const updatedScenes = [...scenes];

            const [movingScene] =
                updatedScenes.splice(currentIndex, 1);

            updatedScenes.splice(
                targetIndex,
                0,
                movingScene
            );

            projectStore.updateProjectConfig(
                projectId,
                {
                    ...project.config,
                    scenes: updatedScenes,
                }
            );

            if (selectedSceneId) {
                set({
                    selection: {
                        projectId,
                        sceneId: selectedSceneId,
                    },
                });
            }

            return true;
        },
    })
);