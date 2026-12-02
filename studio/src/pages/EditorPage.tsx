import { calculateTimeline } from "@engine/engine/calculateTimeline";
import { playerController } from "../store/playerController";
import { usePlaybackStore } from "../store/playbackStore";
import { useEffect, useMemo, useRef, useState } from "react";

import EditorLayout from "../components/layout/EditorLayout";
import EditorToolbar from "../components/layout/EditorToolbar";
import SceneSidebar from "../components/layout/SceneSidebar";
import DeleteSceneDialog from "../components/layout/DeleteSceneDialog";
import PreviewWorkspace, { ELEMENT_DRAG_TYPE } from "../components/preview/PreviewWorkspace";
import ElementLibraryPanel from "../components/layout/ElementLibraryPanel";
import ElementLayers from "../components/layout/ElementLayers";
import MediaLibraryPanel from "../components/layout/MediaLibraryPanel";
import PropertiesInspector from "../components/inspector/PropertiesInspector";
import ElementInspector from "../components/inspector/ElementInspector";
import AudioInspector from "../components/inspector/AudioInspector";
import type { DynamicVideoConfig } from "@engine/types/scene";
import TimelinePanel from "../components/timeline/TimelinePanel";

import type { useStudioExport } from "../hooks/useStudioExport";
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
import { getElementDefinition } from "../config/elementRegistry";
import { ELEMENT_CONFIG } from "../config/elements";
import { cloneElement, createElement, getNextElementZIndex } from "../utils/elementFactory";
import { elementsByLayer } from "../utils/elementLayers";
import { translateElements } from "../utils/translateElements";
import { splitElementClip } from "../utils/splitElementClip";
import { readElementImage } from "../utils/readElementImage";
import { readMediaAsset, readVideoAsset } from "../utils/readMediaAsset";
import { readSvgAsset } from "../utils/readSvgAsset";
import {
    getProjectAssets,
    getProjectAsset,
    getRemainingAssetBytes,
    registerProjectAsset,
    renameProjectAsset,
    removeProjectAsset,
} from "../utils/mediaAssets";
import { MEDIA_ASSET_LIMITS } from "@engine/config/mediaAssets";
import type { ElementLayerOperation, ElementLibraryId, ElementSelection, SceneElement } from "../types/element";

type ElementTarget = { projectId: string; sceneId: string };

export default function EditorPage({ studioExport }: { studioExport: ReturnType<typeof useStudioExport> }) {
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

    const [showAudio, setShowAudio] = useState(false);
    const [error, setError] = useState("");
    const [sidebarView, setSidebarView] = useState<"scenes" | "elements" | "layers" | "media">("scenes");
    const [elementSelection, setElementSelection] = useState<(ElementSelection & { additionalIds?: string[] }) | null>(null);
    const [copiedElement, setCopiedElement] = useState<{
        projectId: string;
        element: SceneElement;
    } | null>(null);
    const [elementStatus, setElementStatus] = useState("");
    const [mediaStatus, setMediaStatus] = useState("");
    const [mediaImporting, setMediaImporting] = useState(false);
    const mediaImportLock = useRef(false);
    const draggedElement = useRef<{ id: ElementLibraryId; target: ElementTarget } | null>(null);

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



    const getActiveMediaProject = (targetProjectId: string) => {
        const state = useProjectStore.getState();

        if (state.activeProjectId !== targetProjectId) {
            throw new Error("The active project has changed.");
        }

        const current = state.projects.find(
            (item) => item.id === targetProjectId
        );

        if (!current) {
            throw new Error("Project not found.");
        }

        return current;
    };

    const handleMediaImport = async (
        file: File,
        targetProjectId: string
    ) => {
        if (mediaImportLock.current) return;

        mediaImportLock.current = true;
        setMediaImporting(true);
        setMediaStatus("Validating media...");

        try {
            const current = getActiveMediaProject(targetProjectId);

            if (
                getProjectAssets(current.config).length >=
                MEDIA_ASSET_LIMITS.maximumAssets
            ) {
                throw new Error("Project asset limit reached.");
            }

            if (
                file.size >
                getRemainingAssetBytes(current.config)
            ) {
                throw new Error("Project media storage limit exceeded.");
            }

            const asset =
                file.type === "image/svg+xml"
                    ? await readSvgAsset(file)
                    : file.type.startsWith("video/") ? await readVideoAsset(file) : await readMediaAsset(file);

            // Re-read the latest project after asynchronous decoding.
            // Never overwrite edits made while importing.
            const latest = getActiveMediaProject(targetProjectId);

            const nextConfig = registerProjectAsset(
                latest.config,
                asset
            );

            useProjectStore.getState().updateProjectConfig(
                targetProjectId,
                nextConfig
            );

            setMediaStatus(`Imported ${asset.name}.`);
        } catch (cause) {
            setMediaStatus(
                cause instanceof Error
                    ? cause.message
                    : "Media import failed."
            );
        } finally {
            mediaImportLock.current = false;
            setMediaImporting(false);
        }
    };

    const handleMediaRename = (
        assetId: string,
        name: string
    ) => {
        try {
            const latest = getActiveMediaProject(project.id);

            const nextConfig = renameProjectAsset(
                latest.config,
                assetId,
                name
            );

            useProjectStore.getState().updateProjectConfig(
                project.id,
                nextConfig
            );

            setMediaStatus(`Renamed asset to ${name.trim()}.`);
        } catch (cause) {
            setMediaStatus(
                cause instanceof Error
                    ? cause.message
                    : "Media rename failed."
            );
        }
    };

    const handleMediaRemove = (assetId: string) => {
        try {
            const latest = getActiveMediaProject(project.id);

            const nextConfig = removeProjectAsset(
                latest.config,
                assetId
            );

            useProjectStore.getState().updateProjectConfig(
                project.id,
                nextConfig
            );

            setMediaStatus("Unused asset deleted.");
        } catch (cause) {
            setMediaStatus(
                cause instanceof Error
                    ? cause.message
                    : "Media deletion failed."
            );
        }
    };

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
    const selectedElement = elementSelection?.projectId === project.id &&
        elementSelection.sceneId === activeSceneId
        ? selectedSceneConfig?.elements.find((element) => element.id === elementSelection.elementId)
        : undefined;
    const selectedElements = selectedElement && selectedSceneConfig
        ? [selectedElement, ...selectedSceneConfig.elements.filter((element) =>
            elementSelection?.additionalIds?.includes(element.id))]
        : [];

    const selectElements = (sceneId: string, elementId: string, toggle: boolean, preserveGroup = false) => {
        const ids = sceneId === activeSceneId ? selectedElements.map((element) => element.id) : [];
        if (!toggle && preserveGroup && ids.includes(elementId)) return;
        if (toggle && ids.includes(elementId)) {
            const [primary, ...additionalIds] = ids.filter((id) => id !== elementId);
            setElementSelection(primary ? { projectId: project.id, sceneId, elementId: primary, additionalIds } : null);
            return;
        }
        setElementSelection({ projectId: project.id, sceneId, elementId, additionalIds: toggle ? ids : [] });
    };


    const pendingDeleteScene =
        config.scenes.find(
            (scene) => scene.id === pendingDeleteId
        );

    const insertElement = async (
        id: ElementLibraryId,
        target: ElementTarget,
        options: {
            image?: File;
            assetId?: string;
            position?: SceneElement["position"];
        } = {}
    ) => {
        try {
            const definition = getElementDefinition(id);
            if (definition.availability !== "available" && !(id === "video" && options.assetId)) {
                throw new Error(`${definition.name} is coming soon.`);
            }
            if (options.image && options.assetId !== undefined) {
                throw new Error("Choose only one image source.");
            }

            if (options.assetId !== undefined && id !== "image" && id !== "video") {
                throw new Error("Invalid media element type.");
            }

            const imageSource = options.image
                ? await readElementImage(options.image)
                : undefined;
            const state = useProjectStore.getState();
            const latest = state.projects.find((item) => item.id === state.activeProjectId);
            if (!latest || latest.id !== target.projectId) {
                throw new Error("The original project is no longer open.");
            }
            const currentSelection = useSceneStore.getState().selection;
            const currentScene = latest.config.scenes.find((scene) =>
                currentSelection?.projectId === latest.id && scene.id === currentSelection.sceneId
            ) ?? latest.config.scenes[0];
            if (!currentScene || currentScene.id !== target.sceneId) {
                throw new Error("The active scene changed. Add the element again in the desired scene.");
            }
            if (currentScene.elements.length >= ELEMENT_CONFIG.maximumElementsPerScene) {
                throw new Error(`A scene can contain up to ${ELEMENT_CONFIG.maximumElementsPerScene} elements.`);
            }
            const asset = options.assetId !== undefined
                ? getProjectAsset(latest.config, options.assetId)
                : undefined;

            if (
                options.assetId !== undefined &&
                (!asset || (id === "video" ? asset.type !== "video" : asset.type === "video"))
            ) {
                throw new Error(
                    "The selected media asset is unavailable."
                );
            }

            const zIndex = getNextElementZIndex(currentScene.elements);
            const element: SceneElement = asset?.type === "video" ? {
                id: crypto.randomUUID(), type: "video", assetId: asset.id, name: asset.name,
                position: options.position ?? ELEMENT_CONFIG.defaultPosition, width: Math.min(asset.width, 480),
                start: 0, zIndex,
            } : createElement(id, {
                imageSource,
                imageAssetId: asset?.id,
                position: options.position,
                zIndex,
            });
            state.updateProjectConfig(latest.id, {
                ...latest.config,
                scenes: latest.config.scenes.map((scene) => scene.id === currentScene.id
                    ? { ...scene, elements: [...scene.elements, element] }
                    : scene),
            });
            setElementSelection({ ...target, elementId: element.id });
            setError("");
            const count = currentScene.elements.length + 1;
            setElementStatus(`Added ${definition.name} to ${currentScene.name} · ${count} ${count === 1 ? "element" : "elements"}`);

            if (asset) {
                setMediaStatus(
                    `Added ${asset.name} to ${currentScene.name}.`
                );
            }
            const playback = usePlaybackStore.getState();
            const entry = timeline.find((item) => item.scene.id === currentScene.id);
            // Show the new element past the transparent first frame of its entrance.
            if (entry && playback.projectId === latest.id && playback.status !== "playing" &&
                playback.currentFrame === entry.startFrame) {
                playerController.seekToFrame(Math.min(entry.startFrame + 8, entry.endFrame - 1));
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to add element.");
        }
    };

    const handleAddScene = () => {
        try {
            addScene(project.id);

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
        setError("");
    };

    const handleMoveScene = (
        sceneId: string,
        direction: SceneMoveDirection
    ) => {
        try {
            moveScene(
                project.id,
                sceneId,
                direction
            );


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

            setError("");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to update scene."
            );
        }
    };

    const editElements = (sceneId: string, edit: (elements: SceneElement[]) => SceneElement[]) => {
        const state = useProjectStore.getState();
        if (state.activeProjectId !== project.id || sceneId !== activeSceneId) return;

        const liveSceneId =
            useSceneStore.getState().getSelectedSceneId(project.id);

        if (liveSceneId !== sceneId) return;
        const latest = state.projects.find((item) => item.id === project.id);
        const scene = latest?.config.scenes.find((item) => item.id === sceneId);
        if (!latest || !scene) return;
        const elements = edit(scene.elements);
        if (elements === scene.elements) return;
        state.updateProjectConfig(project.id, {
            ...latest.config,
            scenes: latest.config.scenes.map((item) => item.id === sceneId ? { ...item, elements } : item),
        });
    };

    const editAudio = (edit: (config: DynamicVideoConfig) => DynamicVideoConfig) => {
        const state = useProjectStore.getState();
        if (state.activeProjectId !== project.id) return;
        const latest = state.projects.find((item) => item.id === project.id);
        if (!latest) return;
        const next = edit(latest.config);
        if (next === latest.config) return;
        state.updateProjectConfig(project.id, next);
    };

    const handleElementMove = (sceneId: string, positions: ReadonlyMap<string, SceneElement["position"]>) => {
        editElements(sceneId, (elements) => {
            let changed = false;
            const updated = elements.map((item) => {
                const position = positions.get(item.id);
                if (!position || item.locked || item.hidden ||
                    (item.position.x === position.x && item.position.y === position.y)) return item;
                changed = true;
                return { ...item, position };
            });
            return changed ? updated : elements;
        });
    };

    const editSelected = (edit: (element: SceneElement) => SceneElement) => {
        if (!selectedElement || !activeSceneId) return;
        editElements(activeSceneId, (elements) => {
            let changed = false;

            const updated = elements.map((item) => {
                if (item.id !== selectedElement.id) {
                    return item;
                }

                const next = edit(item);

                if (next !== item) {
                    changed = true;
                }

                return next;
            });

            return changed ? updated : elements;
        });
    };

    const splitClip = (sceneId: string, elementId: string, globalFrame: number) => {
        const entry = timeline.find((item) => item.scene.id === sceneId);
        if (!entry) return;
        playerController.pause();
        editElements(sceneId, (elements) => {
            const index = elements.findIndex((item) => item.id === elementId);
            const element = elements[index];
            if (!element) return elements;
            const clips = splitElementClip(element, globalFrame - entry.startFrame, entry.durationInFrames);
            if (!clips) return elements;
            if (elements.length >= ELEMENT_CONFIG.maximumElementsPerScene) {
                setError(`A scene can contain up to ${ELEMENT_CONFIG.maximumElementsPerScene} elements.`);
                return elements;
            }
            setElementSelection({ projectId: project.id, sceneId, elementId: clips.right.id });
            setError("");
            return [...elements.slice(0, index), clips.left, clips.right, ...elements.slice(index + 1)];
        });
    };

    const setCanvasSelection = (sceneId: string, elements: SceneElement[]) => {
        const [primary, ...others] = elements;
        setElementSelection(primary ? {
            projectId: project.id, sceneId, elementId: primary.id,
            additionalIds: others.map((element) => element.id),
        } : null);
    };

    const removeCanvasSelection = () => {
        if (!activeSceneId) return;
        const ids = new Set(selectedElements.filter((element) => !element.locked).map((element) => element.id));
        if (!ids.size) return;
        editElements(activeSceneId, (elements) => elements.filter((element) => !ids.has(element.id)));
        setCanvasSelection(activeSceneId, selectedElements.filter((element) => element.locked));
    };

    const duplicateCanvasSelection = () => {
        if (!activeSceneId || !selectedElements.length) return;
        const originals = elementsByLayer(selectedElements);
        const positions = translateElements(new Map(originals.map((element) => [element.id, element.position])), { x: 3, y: 3 });
        editElements(activeSceneId, (elements) => {
            if (elements.length + originals.length > ELEMENT_CONFIG.maximumElementsPerScene) {
                setError(`A scene can contain up to ${ELEMENT_CONFIG.maximumElementsPerScene} elements.`);
                return elements;
            }
            const firstLayer = getNextElementZIndex(elements);
            const copies = originals.map((element, index) => ({
                ...cloneElement(element), locked: false, zIndex: firstLayer + index,
                position: positions.get(element.id) ?? element.position,
            }));
            setCanvasSelection(activeSceneId, copies);
            setError("");
            return [...elements, ...copies];
        });
    };

    const addCopy = (
        source: SceneElement | null | undefined,
        sourceProjectId: string = project.id
    ) => {
        if (!source || !activeSceneId) return;

        const state = useProjectStore.getState();

        if (state.activeProjectId !== project.id) return;

        const latest = state.projects.find(
            (item) => item.id === project.id
        );

        if (!latest) return;

        if (
            (source.type === "image" || source.type === "video") &&
            source.assetId !== undefined
        ) {
            if (sourceProjectId !== project.id) {
                setError(
                    "Cannot paste project media into another project. Import the image into this project's Media library first."
                );
                return;
            }

            const asset = getProjectAsset(
                latest.config,
                source.assetId
            );

            if (!asset || (source.type === "video" ? asset.type !== "video" : asset.type === "video")) {
                setError(
                    "Cannot paste this image because its media asset no longer exists. Import the image again."
                );
                return;
            }
        }

        const copy = { ...cloneElement(source), locked: false };
        let added = false;
        editElements(activeSceneId, (elements) => {
            if (elements.length >= ELEMENT_CONFIG.maximumElementsPerScene) return elements;
            added = true;
            return [...elements, { ...copy, zIndex: getNextElementZIndex(elements) }];
        });
        if (added) {
            setElementSelection({ projectId: project.id, sceneId: activeSceneId, elementId: copy.id });
            setError("");
        } else {
            setError(`A scene can contain up to ${ELEMENT_CONFIG.maximumElementsPerScene} elements.`);
        }
    };

    const reorderElement = (operation: ElementLayerOperation) => {
        if (!activeSceneId || !selectedElement || selectedElement.locked) return;
        editElements(activeSceneId, (elements) => {
            const ordered = elementsByLayer(elements);
            const index = ordered.findIndex((item) => item.id === selectedElement.id);
            if (index < 0) return elements;
            const target = {
                "bring-to-front": ordered.length - 1,
                "bring-forward": Math.min(index + 1, ordered.length - 1),
                "send-backward": Math.max(index - 1, 0),
                "send-to-back": 0,
            }[operation];
            if (target === index) return elements;
            const [element] = ordered.splice(index, 1);
            ordered.splice(target, 0, element);
            return ordered.map((item, zIndex) => ({ ...item, zIndex }));
        });
    };

    return (
        <>
            <EditorLayout
                toolbar={
                    <EditorToolbar
                        onExport={import.meta.env.DEV ? (preset) => studioExport.start(config, project.name, preset) : undefined}
                        onProductionExport={import.meta.env.DEV
                            ? (productionProfile) => studioExport.start(config, project.name, { productionProfile })
                            : undefined}
                        exportJob={studioExport}
                        projectName={project.name}
                        onBack={handleBack}
                    />
                }

                sidebar={
                    <div className="editor-sidebar-workspace">
                        <nav className="editor-sidebar-switcher" aria-label="Editor sidebar">
                            <button type="button" aria-pressed={sidebarView === "scenes"} onClick={() => setSidebarView("scenes")}>
                                Scenes
                            </button>
                            <button type="button" aria-pressed={sidebarView === "elements"} onClick={() => setSidebarView("elements")}>
                                Elements
                            </button>
                            <button type="button" aria-pressed={sidebarView === "layers"} onClick={() => setSidebarView("layers")}>
                                Layers
                            </button>
                            <button type="button" aria-pressed={sidebarView === "media"} onClick={() => setSidebarView("media")}>
                                Media
                            </button>
                        </nav>
                        <div className="editor-sidebar-content">
                            {sidebarView === "media" ? (
                                <MediaLibraryPanel
                                    key={project.id}
                                    config={config}
                                    sceneName={selectedScene?.name}
                                    importing={mediaImporting}
                                    status={mediaStatus}
                                    onImport={(file) => {
                                        void handleMediaImport(file, project.id);
                                    }}
                                    onRename={handleMediaRename}
                                    onRemove={handleMediaRemove}
                                    onAdd={(assetId) => {
                                        if (!activeSceneId) return;

                                        const target = {
                                            projectId: project.id,
                                            sceneId: activeSceneId,
                                        };

                                        void insertElement(
                                            getProjectAsset(config, assetId)?.type === "video" ? "video" : "image",
                                            target,
                                            { assetId }
                                        );
                                    }}
                                />
                            ) : sidebarView === "elements" ? (
                                <ElementLibraryPanel
                                    sceneName={selectedScene?.name}
                                    status={elementStatus}
                                    onAdd={(id, image) => {
                                        if (!activeSceneId) return;
                                        const target = { projectId: project.id, sceneId: activeSceneId };
                                        void insertElement(id, target, { image });
                                    }}
                                    onDragStart={(event, id) => {
                                        if (!activeSceneId) {
                                            event.preventDefault();
                                            return;
                                        }
                                        const target = { projectId: project.id, sceneId: activeSceneId };
                                        draggedElement.current = { id, target };
                                        event.dataTransfer.setData(ELEMENT_DRAG_TYPE, id);
                                        event.dataTransfer.effectAllowed = "copy";
                                    }}
                                    onDragEnd={() => { draggedElement.current = null; }}
                                />
                            ) : sidebarView === "layers" ? (
                                <ElementLayers
                                    elements={selectedSceneConfig?.elements ?? []}
                                    selected={selectedElement}
                                    selectedIds={selectedElements.map((element) => element.id)}
                                    canPaste={Boolean(copiedElement && activeSceneId)}
                                    onSelect={(elementId, toggle) => {
                                        if (activeSceneId) selectElements(activeSceneId, elementId, toggle);
                                    }}
                                    onRename={(name) => editSelected((element) => ({ ...element, name }))}
                                    onDuplicate={() => addCopy(selectedElement)}
                                    onRemove={() => {
                                        if (!activeSceneId || !selectedElement || selectedElement.locked) return;
                                        editElements(activeSceneId, (elements) => elements.filter((element) => element.id !== selectedElement.id));
                                        setElementSelection(null);
                                    }}
                                    onCopy={() => setCopiedElement(
                                        selectedElement
                                            ? {
                                                projectId: project.id,
                                                element: structuredClone(selectedElement),
                                            }
                                            : null
                                    )}
                                    onPaste={() => {
                                        if (!copiedElement) return;

                                        addCopy(
                                            copiedElement.element,
                                            copiedElement.projectId
                                        );
                                    }}
                                    onToggle={(property) => editSelected((element) => ({ ...element, [property]: !element[property] }))}
                                    onOrder={reorderElement}
                                />
                            ) : (
                                <SceneSidebar
                                    scenes={scenes}
                                    selectedSceneId={activeSceneId}
                                    onSelectScene={handleSelectScene}
                                    onAddScene={handleAddScene}
                                    onDuplicateScene={handleDuplicateScene}
                                    onDeleteScene={handleRequestDelete}
                                    onMoveScene={handleMoveScene}
                                />
                            )}
                        </div>
                    </div>
                }

                preview={
                    <PreviewWorkspace
                        projectId={project.id}
                        config={config}
                        sceneName={selectedScene?.name}
                        onElementMove={handleElementMove}
                        onElementTransform={(sceneId, elementId, transform) => {
                            editElements(sceneId, (elements) => {
                                const element = elements.find((item) => item.id === elementId);
                                if (!element || element.locked || element.hidden ||
                                    ((element.transform?.scale ?? 1) === transform.scale &&
                                        (element.transform?.rotation ?? 0) === transform.rotation)) return elements;
                                return elements.map((item) => item === element ? { ...item, transform } : item);
                            });
                        }}
                        selection={activeSceneId && selectedElement ? {
                            sceneId: activeSceneId, element: selectedElement, elements: selectedElements,
                        } : undefined}
                        onClearSelection={() => setElementSelection(null)}
                        onRemoveSelection={removeCanvasSelection}
                        onDuplicateSelection={duplicateCanvasSelection}
                        onElementSelect={(sceneId, elementId, toggle) => selectElements(sceneId, elementId, toggle, true)}
                        onElementDrop={(position) => {
                            const drag = draggedElement.current;
                            draggedElement.current = null;
                            if (drag) void insertElement(drag.id, drag.target, { position });
                        }}
                     />
                }

                inspector={
                    showAudio && selectedSceneConfig ? (
                        <AudioInspector key={selectedSceneConfig.id}
                            scene={selectedSceneConfig}
                            fps={config.settings.fps}
                            settings={config.settings.audio}
                            sceneFrames={timeline.find((entry) => entry.scene.id === selectedSceneConfig.id)?.durationInFrames ?? 1}
                            currentSceneFrame={() => {
                                const entry = timeline.find((item) => item.scene.id === selectedSceneConfig.id);
                                const frame = usePlaybackStore.getState().currentFrame;
                                return entry ? Math.max(0, Math.min(entry.durationInFrames - 1, frame - entry.startFrame)) : 0;
                            }}
                            onSceneChange={(changes) => editAudio((latest) => {
                                if (!latest.scenes.some((scene) => scene.id === selectedSceneConfig.id)) return latest;
                                return {
                                    ...latest, scenes: latest.scenes.map((scene) => scene.id === selectedSceneConfig.id
                                        ? { ...scene, ...(typeof changes === "function" ? changes(scene) : changes) }
                                        : scene),
                                };
                            })}
                            onSettingsChange={(change) => editAudio((latest) => ({
                                ...latest, settings: { ...latest.settings, audio: change(latest.settings.audio ?? {}) },
                            }))}
                            onBack={() => setShowAudio(false)}
                        />
                    ) : selectedElement && selectedElements.length === 1 && activeSceneId ? (
                        <ElementInspector
                            key={`${project.id}/${activeSceneId}/${selectedElement.id}`}
                            element={selectedElement}
                            mediaAssets={getProjectAssets(config)}
                            fps={config.settings.fps}
                            compositionWidth={config.settings.width}
                            sceneFrames={timeline.find((entry) => entry.scene.id === activeSceneId)?.durationInFrames ?? 1}
                            onChange={(changes) => editSelected((element) => {
                                if (element.locked || element.type !== selectedElement.type) return element;
                                if (element.type === "image") {
                                    const updatesSource = "src" in changes;
                                    const updatesAsset = "assetId" in changes;

                                    if (updatesSource || updatesAsset) {
                                        if (updatesSource && updatesAsset) {
                                            return element;
                                        }

                                        const state = useProjectStore.getState();

                                        const latest = state.projects.find(
                                            (item) => item.id === project.id
                                        );

                                        if (
                                            !latest ||
                                            state.activeProjectId !== project.id
                                        ) {
                                            return element;
                                        }

                                        if (element.assetId !== undefined) {
                                            if (
                                                updatesSource ||
                                                !("assetId" in changes) ||
                                                typeof changes.assetId !== "string"
                                            ) {
                                                return element;
                                            }

                                            const asset = getProjectAsset(
                                                latest.config,
                                                changes.assetId
                                            );

                                            if (!asset || (asset.type !== "image" && asset.type !== "svg")) {
                                                return element;
                                            }
                                        } else {
                                            if (
                                                updatesAsset ||
                                                !("src" in changes) ||
                                                typeof changes.src !== "string" ||
                                                !changes.src.trim() ||
                                                selectedElement.type !== "image" ||
                                                element.src !== selectedElement.src
                                            ) {
                                                return element;
                                            }
                                        }
                                    }
                                }

                                // The inspector generates variant-specific updates for the element it receives.
                                return { ...element, ...changes } as SceneElement;
                            })}
                            onBack={() => setElementSelection(null)}
                        />
                    ) : <PropertiesInspector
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
                        audio={config.settings.audio}
                        onOpenAudio={() => setShowAudio(true)}
                        selectedSceneId={activeSceneId}
                        onSelectScene={handleSelectScene}
                        onSplitElement={splitClip}
                        selectedElementIds={selectedElements.map((element) => element.id)}
                        onSelectElement={(sceneId, elementId, frame) => {
                            setShowAudio(false);
                            playerController.pause();
                            selectScene(project.id, sceneId);
                            playerController.seekToFrame(frame);
                            selectElements(sceneId, elementId, false);
                        }}
                        onChangeElementTiming={(sceneId, elementId, timing) => {
                            editElements(sceneId, (elements) => elements.map((element) =>
                                element.id === elementId && !element.locked ? { ...element, ...timing } : element));
                        }}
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
