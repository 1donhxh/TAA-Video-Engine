import { calculateTimeline } from "@engine/engine/calculateTimeline";
import { playerController } from "../store/playerController";
import { usePlaybackStore } from "../store/playbackStore";
import { useEffect, useMemo, useState } from "react";

import EditorLayout from "../components/layout/EditorLayout";
import EditorToolbar from "../components/layout/EditorToolbar";
import SceneSidebar from "../components/layout/SceneSidebar";
import DeleteSceneDialog from "../components/layout/DeleteSceneDialog";
import PreviewWorkspace from "../components/preview/PreviewWorkspace";
import PropertiesInspector from "../components/inspector/PropertiesInspector";
import TimelinePanel from "../components/timeline/TimelinePanel";

import { useSceneKeyboard } from "../hooks/useSceneKeyboard";

import type {
    SidebarScene,
} from "../components/layout/SceneSidebar";

import type {
    SceneConfig,
    SceneMoveDirection,
} from "../types/scene";

import { validateTiming } from "../utils/timingUtils";

import {
    resolveBackground,
    validateBackground,
} from "../utils/backgroundUtils";

import { useProjectStore } from "../store/projectStore";
import { useSceneStore } from "../store/sceneStore";

export default function EditorPage() {
    const project = useProjectStore((state) =>
        state.projects.find(
            (item) => item.id === state.activeProjectId
        )
    );

    const closeProject = useProjectStore(
        (state) => state.closeProject
    );

    const updateProjectConfig = useProjectStore(
        (state) => state.updateProjectConfig
    );

    const selection = useSceneStore(
        (state) => state.selection
    );

    const selectScene = useSceneStore(
        (state) => state.selectScene
    );

    const clearSelection = useSceneStore(
        (state) => state.clearSelection
    );

    const addScene = useSceneStore(
        (state) => state.addScene
    );

    const duplicateScene = useSceneStore(
        (state) => state.duplicateScene
    );

    const deleteScene = useSceneStore(
        (state) => state.deleteScene
    );

    const moveScene = useSceneStore(
        (state) => state.moveScene
    );

    const [isDirty, setIsDirty] = useState(false);
    const [error, setError] = useState("");

    const [pendingDeleteId, setPendingDeleteId] =
        useState<string | null>(null);

    const keyboardScenes =
        project?.config.scenes ?? [];

    const keyboardSelectedId =
        keyboardScenes.find(
            (scene) =>
                selection?.projectId === project?.id &&
                scene.id === selection?.sceneId
        )?.id ??
        keyboardScenes[0]?.id ??
        null;

    const config = project?.config;
    const projectId = project?.id;
    const timeline = useMemo(() => config ? calculateTimeline(config) : [], [config]);

    const handleSelectScene = (sceneId: string) => {
        const entry = timeline.find((item) => item.scene.id === sceneId);
        if (!projectId || !entry) return;
        playerController.pause();
        playerController.seekToFrame(entry.startFrame);
        selectScene(projectId, sceneId);
    };

    useEffect(() => {
        if (!projectId) return;
        const sceneAt = (frame: number) => timeline.find(
            (entry) => frame >= entry.startFrame && frame < entry.endFrame
        );
        const selected = useSceneStore.getState().selection;
        const entry = timeline.find((item) => selected?.projectId === projectId &&
            item.scene.id === selected.sceneId);
        const current = usePlaybackStore.getState();
        // A structural edit may move the selected scene to a new frame range.
        if (entry && current.projectId === projectId &&
            sceneAt(current.currentFrame)?.scene.id !== entry.scene.id) {
            playerController.seekToFrame(entry.startFrame);
        }
        return usePlaybackStore.subscribe((state, previous) => {
            if (state.projectId !== projectId || state.currentFrame === previous.currentFrame) return;
            const active = sceneAt(state.currentFrame);
            const selection = useSceneStore.getState().selection;
            if (active && (selection?.projectId !== projectId || selection.sceneId !== active.scene.id)) {
                selectScene(projectId, active.scene.id);
            }
        });
    }, [projectId, timeline, selectScene]);

    useSceneKeyboard({
        sceneIds: keyboardScenes.map(
            (scene) => scene.id
        ),

        selectedSceneId: keyboardSelectedId,

        enabled:
            Boolean(project) &&
            pendingDeleteId === null,

        onSelectScene: handleSelectScene,
    });

    if (!project || !config) {
        return (
            <div className="editor-project-error">
                <h2>Project not found</h2>

                <button onClick={closeProject}>
                    Return to dashboard
                </button>
            </div>
        );
    }



    const scenes: SidebarScene[] =
    config.scenes.map((scene) => ({
        id: scene.id,

        name: scene.name,

        durationInSeconds:
            scene.durationInSeconds,

        background: resolveBackground(
            config.settings.background,
            scene.background
        ),

        elementCount:
            scene.elements.length,

        hasNarration:
            Boolean(scene.narration?.trim()),

        soundEffectCount:
            scene.soundEffects?.length ?? 0,

        timingMode:
            scene.timingMode ?? "auto",
    }));

    const selectedScene =
        scenes.find(
            (scene) =>
                selection?.projectId === project.id &&
                scene.id === selection.sceneId
        ) ?? scenes[0];

    const activeSceneId =
        selectedScene?.id ?? null;

    const selectedSceneConfig =
        config.scenes.find(
            (scene) => scene.id === activeSceneId
        );


    const pendingDeleteScene =
        config.scenes.find(
            (scene) => scene.id === pendingDeleteId
        );

    const handleAddScene = () => {
        try {
            addScene(project.id);

            setIsDirty(true);
            setError("");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to add scene."
            );
        }
    };

    const handleDuplicateScene = (
        sceneId: string
    ) => {
        try {
            duplicateScene(project.id, sceneId);

            setIsDirty(true);
            setError("");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to duplicate scene."
            );
        }
    };

    const handleRequestDelete = (
        sceneId: string
    ) => {
        if (config.scenes.length <= 1) {
            setError(
                "A project must contain at least one scene."
            );

            return;
        }

        setPendingDeleteId(sceneId);
    };

    const handleConfirmDelete = () => {
        if (!pendingDeleteId) {
            throw new Error("No scene selected.");
        }

        deleteScene(
            project.id,
            pendingDeleteId
        );

        setPendingDeleteId(null);
        setIsDirty(true);
        setError("");
    };

    const handleMoveScene = (
        sceneId: string,
        direction: SceneMoveDirection
    ) => {
        try {
            const moved = moveScene(
                project.id,
                sceneId,
                direction
            );

            if (moved) {
                setIsDirty(true);
            }

            setError("");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to move scene."
            );
        }
    };

    const handleBack = () => {
        clearSelection();
        closeProject();
    };

    const updateScene = (
        updatedScene: SceneConfig
    ) => {
        try {
            validateTiming(updatedScene);

            if (updatedScene.background) {
                validateBackground(
                    updatedScene.background
                );
            }

            const latestProject =
                useProjectStore
                    .getState()
                    .projects.find(
                        (item) => item.id === project.id
                    );

            if (!latestProject) {
                throw new Error("Project not found.");
            }

            const exists =
                latestProject.config.scenes.some(
                    (scene) =>
                        scene.id === updatedScene.id
                );

            if (!exists) {
                throw new Error("Scene not found.");
            }

            const updatedConfig = {
                ...latestProject.config,

                scenes:
                    latestProject.config.scenes.map(
                        (scene) =>
                            scene.id === updatedScene.id
                                ? updatedScene
                                : scene
                    ),
            };

            updateProjectConfig(
                project.id,
                updatedConfig
            );

            setIsDirty(true);
            setError("");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to update scene."
            );
        }
    };

    return (
        <>
            <EditorLayout
                toolbar={
                    <EditorToolbar
                        projectName={project.name}
                        isDirty={isDirty}
                        onBack={handleBack}
                    />
                }

                sidebar={
                    <SceneSidebar
                        scenes={scenes}
                        selectedSceneId={activeSceneId}
                        onSelectScene={handleSelectScene}
                        onAddScene={handleAddScene}
                        onDuplicateScene={
                            handleDuplicateScene
                        }
                        onDeleteScene={
                            handleRequestDelete
                        }
                        onMoveScene={
                            handleMoveScene
                        }
                    />
                }

                preview={
                    <PreviewWorkspace
                        projectId={project.id}
                        config={config}
                        sceneName={selectedScene?.name}
                     />
                }

                inspector={
                    <PropertiesInspector
                        scene={selectedSceneConfig}
                        scenes={config.scenes}
                        projectBackground={
                            config.settings.background
                        }
                        width={config.settings.width}
                        height={config.settings.height}
                        onSceneChange={updateScene}
                    />
                }

                timeline={
                    <TimelinePanel
                        timeline={timeline}
                        fps={config.settings.fps}
                        selectedSceneId={activeSceneId}
                        onSelectScene={handleSelectScene}
                    />
                }
            />

            {pendingDeleteScene && (
                <DeleteSceneDialog
                    key={pendingDeleteScene.id}
                    scene={pendingDeleteScene}
                    onClose={() =>
                        setPendingDeleteId(null)
                    }
                    onConfirm={handleConfirmDelete}
                />
            )}

            {error && (
                <div
                    className="editor-error-toast"
                    role="alert"
                >
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => setError("")}
                    >
                        Dismiss
                    </button>
                </div>
            )}
        </>
    );
}