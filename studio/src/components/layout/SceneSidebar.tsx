import { useEffect, useRef, useState } from "react";

import {
    Plus,
    Film,
    Layers,
    GripVertical,
    Mic,
    AudioLines,
    Clock,
} from "lucide-react";

import Panel from "../ui/Panel";
import Button from "../ui/Button";
import IconButton from "../ui/IconButton";
import SceneActionMenu from "./SceneActionMenu";

import type { SceneMoveDirection } from "../../types/scene";
import type { BackgroundConfig } from "@engine/types/engine";

import {
    DEFAULT_BACKGROUND,
    resolveBackground,
} from "../../utils/backgroundUtils";

export type SidebarScene = {
    id: string;
    name: string;
    durationInSeconds: number;
    background?: BackgroundConfig;
    elementCount?: number;
    hasNarration?: boolean;
    soundEffectCount?: number;
    timingMode?: "auto" | "fixed";
};

type SceneSidebarProps = {
    scenes: SidebarScene[];
    selectedSceneId: string | null;
    onSelectScene: (id: string) => void;
    onAddScene?: () => void;
    onDuplicateScene?: (id: string) => void;
    onDeleteScene?: (id: string) => void;
    onMoveScene?: (
        id: string,
        direction: SceneMoveDirection
    ) => void;
};

export default function SceneSidebar({
    scenes,
    selectedSceneId,
    onSelectScene,
    onAddScene,
    onDuplicateScene,
    onDeleteScene,
    onMoveScene,
}: SceneSidebarProps) {
    const listRef = useRef<HTMLDivElement>(null);

    const selectedCardRef =
        useRef<HTMLDivElement>(null);

    const draggedSceneRef =
        useRef<string | null>(null);

    const [draggedSceneId, setDraggedSceneId] =
        useState<string | null>(null);

    const [dropTargetId, setDropTargetId] =
        useState<string | null>(null);

    // Calculate scene timestamps
    let elapsed = 0;

    const timedScenes = scenes.map((scene) => {
        const start = elapsed;

        elapsed += scene.durationInSeconds;

        return {
            ...scene,
            start,
            end: elapsed,
        };
    });

    const totalDuration = elapsed;

    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);

        return `${String(minutes).padStart(
            2,
            "0"
        )}:${String(remaining).padStart(2, "0")}`;
    };

    const selectedIndex = scenes.findIndex((scene) => scene.id === selectedSceneId);

    // Keep selected scene visible
    useEffect(() => {
        const list = listRef.current;
        const card = selectedCardRef.current;

        if (!list || !card) return;

        const listRect =
            list.getBoundingClientRect();

        const cardRect =
            card.getBoundingClientRect();

        if (cardRect.top < listRect.top) {
            list.scrollTop +=
                cardRect.top - listRect.top - 4;
        } else if (
            cardRect.bottom > listRect.bottom
        ) {
            list.scrollTop +=
                cardRect.bottom - listRect.bottom + 4;
        }
    }, [selectedSceneId, selectedIndex]);

    // Keyboard navigation
    const handleSceneKeyDown = (
        event: React.KeyboardEvent<HTMLButtonElement>,
        index: number
    ) => {
        if (
            event.ctrlKey ||
            event.altKey ||
            event.metaKey ||
            event.shiftKey
        ) {
            return;
        }

        let nextIndex = index;

        switch (event.key) {
            case "ArrowUp":
                nextIndex = Math.max(0, index - 1);
                break;

            case "ArrowDown":
                nextIndex = Math.min(
                    scenes.length - 1,
                    index + 1
                );
                break;

            case "Home":
                nextIndex = 0;
                break;

            case "End":
                nextIndex = scenes.length - 1;
                break;

            default:
                return;
        }

        event.preventDefault();
        event.stopPropagation();

        const nextScene = scenes[nextIndex];

        if (!nextScene) return;

        onSelectScene(nextScene.id);

        const buttons =
            listRef.current?.querySelectorAll<HTMLButtonElement>(
                ".scene-select-button"
            );

        buttons?.[nextIndex]?.focus({
            preventScroll: true,
        });
    };

    // Drag-and-drop controls
    const resetDrag = () => {
        draggedSceneRef.current = null;
        setDraggedSceneId(null);
        setDropTargetId(null);
    };

    const handleDragStart = (
        event: React.DragEvent<HTMLElement>,
        sceneId: string
    ) => {
        if (!onMoveScene) {
            event.preventDefault();
            return;
        }

        draggedSceneRef.current = sceneId;

        setDraggedSceneId(sceneId);

        event.dataTransfer.effectAllowed = "move";

        event.dataTransfer.setData(
            "text/plain",
            sceneId
        );

        const card = event.currentTarget.closest(
            ".scene-card"
        );

        if (card) {
            event.dataTransfer.setDragImage(
                card,
                20,
                20
            );
        }
    };

    const handleDragOver = (
        event: React.DragEvent<HTMLDivElement>,
        sceneId: string
    ) => {
        if (
            !draggedSceneRef.current ||
            !onMoveScene
        ) {
            return;
        }

        event.preventDefault();

        event.dataTransfer.dropEffect = "move";

        if (
            draggedSceneRef.current !== sceneId
        ) {
            setDropTargetId(sceneId);
        } else {
            setDropTargetId(null);
        }
    };

    const handleDrop = (
        event: React.DragEvent<HTMLDivElement>,
        targetSceneId: string
    ) => {
        event.preventDefault();
        event.stopPropagation();

        const sourceSceneId =
            draggedSceneRef.current;

        if (
            !sourceSceneId ||
            !onMoveScene ||
            sourceSceneId === targetSceneId
        ) {
            resetDrag();
            return;
        }

        const sourceIndex = scenes.findIndex(
            (scene) => scene.id === sourceSceneId
        );

        const targetIndex = scenes.findIndex(
            (scene) => scene.id === targetSceneId
        );

        if (
            sourceIndex === -1 ||
            targetIndex === -1
        ) {
            resetDrag();
            return;
        }

        const direction: SceneMoveDirection =
            sourceIndex < targetIndex
                ? "down"
                : "up";

        const distance = Math.abs(
            targetIndex - sourceIndex
        );

        try {
            for (
                let index = 0;
                index < distance;
                index++
            ) {
                onMoveScene(
                    sourceSceneId,
                    direction
                );
            }

            onSelectScene(sourceSceneId);
        } finally {
            resetDrag();
        }
    };

    return (
        <Panel
            title="Scenes"
            className="scene-sidebar"
            actions={
                <IconButton
                    icon={<Plus size={18} />}
                    label="Add scene"
                    onClick={onAddScene}
                    disabled={!onAddScene}
                />
            }
        >
            {/* Scene summary */}
            <div className="scene-summary">
                <Layers size={16} />

                <span>
                    {scenes.length}{" "}
                    {scenes.length === 1
                        ? "scene"
                        : "scenes"}
                </span>

                <span
                    className={
                        totalDuration > 60
                            ? "scene-summary-warning"
                            : ""
                    }
                >
                    {totalDuration.toFixed(1)}s
                </span>
            </div>

            {/* Scene list */}
            <div
                className="scene-list"
                ref={listRef}
                aria-label="Video scenes"
            >
                {timedScenes.map((scene, index) => {
                    const selected =
                        scene.id === selectedSceneId;

                    const dragging =
                        scene.id === draggedSceneId;

                    const dropTarget =
                        scene.id === dropTargetId;

                    const background =
                        resolveBackground(
                            DEFAULT_BACKGROUND,
                            scene.background
                        );

                    const gridSize =
                        (background.gridSize ?? 40) / 4;

                    return (
                        <div
                            key={scene.id}
                            ref={
                                selected
                                    ? selectedCardRef
                                    : undefined
                            }
                            className={[
                                "scene-card",
                                selected
                                    ? "scene-card--selected"
                                    : "",
                                dragging
                                    ? "scene-card--dragging"
                                    : "",
                                dropTarget
                                    ? "scene-card--drop-target"
                                    : "",
                            ]
                                .filter(Boolean)
                                .join(" ")}
                            onDragOver={(event) =>
                                handleDragOver(
                                    event,
                                    scene.id
                                )
                            }
                            onDrop={(event) =>
                                handleDrop(
                                    event,
                                    scene.id
                                )
                            }
                        >
                            {/* Scene header */}
                            <div className="scene-card-header">
                                <span
                                    className="scene-drag-handle"
                                    draggable={
                                        Boolean(onMoveScene)
                                    }
                                    title="Drag to reorder scene"
                                    onDragStart={(event) =>
                                        handleDragStart(
                                            event,
                                            scene.id
                                        )
                                    }
                                    onDragEnd={resetDrag}
                                >
                                    <GripVertical size={16} />
                                </span>

                                <span>
                                    Scene {index + 1}
                                </span>

                                <SceneActionMenu
                                    sceneName={scene.name}
                                    onDuplicate={
                                        onDuplicateScene
                                            ? () =>
                                                onDuplicateScene(
                                                    scene.id
                                                )
                                            : undefined
                                    }
                                    onDelete={
                                        onDeleteScene &&
                                        scenes.length > 1
                                            ? () =>
                                                onDeleteScene(
                                                    scene.id
                                                )
                                            : undefined
                                    }
                                    onMoveUp={
                                        onMoveScene &&
                                        index > 0
                                            ? () =>
                                                onMoveScene(
                                                    scene.id,
                                                    "up"
                                                )
                                            : undefined
                                    }
                                    onMoveDown={
                                        onMoveScene &&
                                        index <
                                            scenes.length - 1
                                            ? () =>
                                                onMoveScene(
                                                    scene.id,
                                                    "down"
                                                )
                                            : undefined
                                    }
                                />
                            </div>

                            {/* Scene selection */}
                            <button
                                type="button"
                                className="scene-select-button"
                                aria-pressed={selected}
                                aria-label={`Scene ${
                                    index + 1
                                }: ${scene.name}`}
                                onClick={() =>
                                    onSelectScene(scene.id)
                                }
                                onKeyDown={(event) =>
                                    handleSceneKeyDown(
                                        event,
                                        index
                                    )
                                }
                            >
                                {/* Background thumbnail */}
                                <div
                                    className="scene-thumbnail scene-thumbnail--background"
                                    style={{
                                        backgroundColor:
                                            background.color,
                                        backgroundImage: "none",
                                    }}
                                >
                                    {background.type ===
                                        "grid" && (
                                        <div
                                            className="scene-thumbnail-grid"
                                            style={{
                                                backgroundImage: `
                                                    linear-gradient(
                                                        to right,
                                                        ${background.gridColor} 1px,
                                                        transparent 1px
                                                    ),
                                                    linear-gradient(
                                                        to bottom,
                                                        ${background.gridColor} 1px,
                                                        transparent 1px
                                                    )
                                                `,
                                                backgroundSize:
                                                    `${gridSize}px ${gridSize}px`,
                                                opacity:
                                                    background.opacity ??
                                                    0.35,
                                            }}
                                        />
                                    )}

                                    <div className="scene-thumbnail-icon">
                                        <Film size={20} />
                                    </div>

                                    <span className="scene-thumbnail-number">
                                        {String(
                                            index + 1
                                        ).padStart(2, "0")}
                                    </span>

                                    {selected && (
                                        <span className="scene-thumbnail-selected">
                                            Selected
                                        </span>
                                    )}
                                </div>

                                {/* Scene information */}
                                <div className="scene-details">
                                    <span className="scene-name">
                                        {scene.name}
                                    </span>

                                    <span className="scene-duration">
                                        {scene.durationInSeconds.toFixed(
                                            1
                                        )}s
                                    </span>
                                </div>

                                {/* Timeline range */}
                                <div className="scene-time-range">
                                    <Clock size={11} />

                                    <span>
                                        {formatTime(scene.start)}
                                        {" – "}
                                        {formatTime(scene.end)}
                                    </span>
                                </div>

                                {/* Metadata indicators */}
                                <div className="scene-indicators">
                                    <span
                                        className="scene-indicator"
                                        title="Visual elements"
                                    >
                                        <Layers size={12} />

                                        {scene.elementCount ?? 0}
                                    </span>

                                    <span
                                        className={`scene-indicator ${
                                            scene.hasNarration
                                                ? "scene-indicator--active"
                                                : ""
                                        }`}
                                        title={
                                            scene.hasNarration
                                                ? "Narration included"
                                                : "No narration"
                                        }
                                    >
                                        <Mic size={12} />
                                    </span>

                                    <span
                                        className={`scene-indicator ${
                                            (scene.soundEffectCount ??
                                                0) > 0
                                                ? "scene-indicator--active"
                                                : ""
                                        }`}
                                        title="Sound effects"
                                    >
                                        <AudioLines size={12} />

                                        {scene.soundEffectCount ??
                                            0}
                                    </span>

                                    <span className="scene-timing-mode">
                                        {scene.timingMode ===
                                            "fixed"
                                            ? "Fixed"
                                            : "Auto"}
                                    </span>
                                </div>
                            </button>
                        </div>
                    );
                })}

                {scenes.length === 0 && (
                    <div className="panel-placeholder">
                        <Film size={28} />

                        <span>No scenes yet</span>
                    </div>
                )}
            </div>

            {/* Add scene */}
            <Button
                variant="ghost"
                className="add-scene-button"
                onClick={onAddScene}
                disabled={!onAddScene}
            >
                <Plus size={16} />
                Add Scene
            </Button>
        </Panel>
    );
}