import {
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
} from "react";
import { createPortal } from "react-dom";

import {
    Monitor,
    Maximize,
    Minimize,
    Clapperboard,
} from "lucide-react";

import IconButton from "../ui/IconButton";
import LivePreview from "./LivePreview";
import PlaybackControls from "./PlaybackControls";
import "../../styles/playback.css";

import type {
    DynamicVideoConfig,
} from "@engine/types/scene";

import type {
    AudioManifest,
} from "@engine/types/audio";
import type { DragEvent, PointerEvent } from "react";
import type { ElementTransform, SceneElement } from "@engine/types/scene";
import TransformHandles from "./TransformHandles";
import { translateElements } from "../../utils/translateElements";

const movablePositions = (elements: SceneElement[]) => new Map(
    elements.filter((element) => !element.locked && !element.hidden)
        .map((element) => [element.id, element.position])
);
import { playerController } from "../../store/playerController";

export const ELEMENT_DRAG_TYPE = "application/x-taa-element";



type PreviewWorkspaceProps = {
    projectId: string;
    config: DynamicVideoConfig;
    sceneName?: string;
    audioManifest?: AudioManifest;
    onElementDrop: (position: SceneElement["position"]) => void;
    onElementMove: (sceneId: string, positions: ReadonlyMap<string, SceneElement["position"]>) => void;
    onElementSelect: (sceneId: string, elementId: string, toggle: boolean) => void;
    selection?: { sceneId: string; element: SceneElement; elements: SceneElement[] };
    onClearSelection: () => void;
    onRemoveSelection: () => void;
    onDuplicateSelection: () => void;
    onElementTransform: (sceneId: string, elementId: string, transform: ElementTransform) => void;
};

export default function PreviewWorkspace({
    projectId,
    config,
    sceneName = "Video Preview",
    audioManifest,
    onElementDrop,
    onElementMove,
    onElementSelect,
    selection,
    onClearSelection,
    onRemoveSelection,
    onDuplicateSelection,
    onElementTransform,
}: PreviewWorkspaceProps) {
    const workspaceId = useId();
    const [zoom, setZoom] = useState(1);
    const [selectedNode, setSelectedNode] = useState<HTMLElement | null>(null);
    const [isDropTarget, setIsDropTarget] = useState(false);
    const [isMovingElement, setIsMovingElement] = useState(false);
    const [guides, setGuides] = useState({ x: false, y: false });
    const move = useRef<{
        pointerId: number;
        sceneId: string;
        elementId: string;
        x: number;
        y: number;
        position: SceneElement["position"];
        positions: ReturnType<typeof movablePositions>;
        canvasWidth: number;
        canvasHeight: number;
        moved: boolean;
    } | null>(null);
    const workspaceRef =
        useRef<HTMLDivElement>(null);

    const selectedSceneId = selection?.sceneId;
    const selectedElementId = selection?.element.id;
    const selectedHidden = selection?.element.hidden;
    useLayoutEffect(() => {
        const selector = selectedSceneId && selectedElementId && !selectedHidden
            ? `[data-scene-id="${CSS.escape(selectedSceneId)}"] [data-scene-element="${CSS.escape(selectedElementId)}"]`
            : null;
        setSelectedNode(selector ? workspaceRef.current?.querySelector<HTMLElement>(selector) ?? null : null);
    }, [config, selectedSceneId, selectedElementId, selectedHidden]);

    const [isFullscreen, setIsFullscreen] =
        useState(false);

    const [fullscreenError, setFullscreenError] =
        useState("");



    const {
        width,
        height,
        fps,
    } = config.settings;

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(
                document.fullscreenElement ===
                    workspaceRef.current
            );
        };

        document.addEventListener(
            "fullscreenchange",
            handleFullscreenChange
        );

        return () => {
            document.removeEventListener(
                "fullscreenchange",
                handleFullscreenChange
            );
        };
    }, []);

    const toggleFullscreen = async () => {
        try {
            setFullscreenError("");

            if (
                document.fullscreenElement ===
                workspaceRef.current
            ) {
                await document.exitFullscreen();
            } else {
                await workspaceRef.current
                    ?.requestFullscreen();
            }
        } catch {
            setFullscreenError(
                "Unable to enter fullscreen."
            );
        }
    };

    const hasScenes =
        config.scenes.length > 0;

    const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
        if (!hasScenes || !event.dataTransfer.types.includes(ELEMENT_DRAG_TYPE)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        setIsDropTarget(true);
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        setIsDropTarget(false);
        if (!hasScenes || !event.dataTransfer.types.includes(ELEMENT_DRAG_TYPE)) return;
        event.preventDefault();
        const canvas = event.currentTarget.getBoundingClientRect();
        if (!canvas.width || !canvas.height) return;
        onElementDrop({
            x: Math.max(0, Math.min(100, (event.clientX - canvas.left) / canvas.width * 100)),
            y: Math.max(0, Math.min(100, (event.clientY - canvas.top) / canvas.height * 100)),
        });
    };

    const startElementMove = (event: PointerEvent<HTMLDivElement>) => {
        if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
        const node = event.target.closest("[data-scene-element]");
        event.currentTarget.focus({ preventScroll: true });
        if (!node) {
            onClearSelection();
            return;
        }
        const elementId = node?.getAttribute("data-scene-element");
        const sceneId = node?.closest("[data-scene-id]")?.getAttribute("data-scene-id");
        const element = config.scenes.find((scene) => scene.id === sceneId)
            ?.elements.find((item) => item.id === elementId);
        const canvas = event.currentTarget.getBoundingClientRect();
        if (!sceneId || !element || !canvas.width || !canvas.height) return;

        const toggle = event.ctrlKey || event.metaKey;
        onElementSelect(sceneId, element.id, toggle);
        if (toggle || element.locked) return;
        const group = selection?.sceneId === sceneId && selection.elements.some((item) => item.id === element.id)
            ? selection.elements : [element];
        event.preventDefault();
        playerController.pause();
        event.currentTarget.setPointerCapture(event.pointerId);
        move.current = {
            pointerId: event.pointerId,
            sceneId,
            elementId: element.id,
            x: event.clientX,
            y: event.clientY,
            position: element.position,
            positions: movablePositions(group),
            canvasWidth: canvas.width,
            canvasHeight: canvas.height,
            moved: false,
        };
        setIsMovingElement(true);
    };

    const moveElement = (event: PointerEvent<HTMLDivElement>) => {
        const drag = move.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        if (!drag.moved && drag.x === event.clientX && drag.y === event.clientY) return;
        drag.moved = true;
        const constrain = (value: number, canvasSize: number) => {
            const bounded = Math.max(0, Math.min(100, value));
            if (event.shiftKey) return Math.round(bounded / 5) * 5;
            return Math.abs(bounded - 50) * canvasSize / 100 <= 5 ? 50 : bounded;
        };
        const positions = translateElements(drag.positions, {
            x: constrain(drag.position.x + (event.clientX - drag.x) / drag.canvasWidth * 100, drag.canvasWidth) - drag.position.x,
            y: constrain(drag.position.y + (event.clientY - drag.y) / drag.canvasHeight * 100, drag.canvasHeight) - drag.position.y,
        });
        const anchor = positions.get(drag.elementId);
        const x = Math.abs((anchor?.x ?? 0) - 50) < 0.0001;
        const y = Math.abs((anchor?.y ?? 0) - 50) < 0.0001;
        setGuides((current) => current.x === x && current.y === y ? current : { x, y });
        onElementMove(drag.sceneId, positions);
    };

    const fitWidth = `min(${100 * zoom}cqw, ${(width / height) * 100 * zoom}cqh)`;
    const fitHeight = `min(${(height / width) * 100 * zoom}cqw, ${100 * zoom}cqh)`;

    return (
        <div
            id={workspaceId}
            className="preview-workspace"
            ref={workspaceRef}
        >
            {/* Preview toolbar */}
            <div className="preview-toolbar">
                <div className="preview-toolbar-title">
                    <Monitor size={16} />

                    <strong>Preview</strong>

                    <span className="preview-scene-name" title={sceneName}>{sceneName}</span>
                </div>

                <span className="preview-resolution">
                    {width} × {height}
                </span>
            </div>

            {/* Live rendering workspace */}
            <div className="preview-stage preview-stage--scroll">
                <div className="preview-canvas-viewport" style={{
                    width: `max(100%, ${fitWidth})`,
                    height: `max(100%, ${fitHeight})`,
                }}>
                {selection && (
                    <style>{selection.elements.map((element) =>
                        `#${CSS.escape(workspaceId)} [data-scene-id="${CSS.escape(selection.sceneId)}"] [data-scene-element="${CSS.escape(element.id)}"] { outline: 4px ${element.locked ? "dashed" : "solid"} #fbc32e; outline-offset: 4px; }`
                    ).join("\n")}</style>
                )}
                <div
                    className={`workspace-canvas workspace-canvas--live${isDropTarget ? " element-drop-target" : ""}${isMovingElement ? " moving-element" : ""}`}
                    tabIndex={0}
                    aria-label="Video canvas"
                    onKeyDown={(event) => {
                        if (!selection || event.target !== event.currentTarget || event.altKey) return;
                        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
                            event.preventDefault();
                            onDuplicateSelection();
                            return;
                        }
                        if (event.ctrlKey || event.metaKey) return;
                        if (event.key === "Delete") {
                            event.preventDefault();
                            onRemoveSelection();
                            return;
                        }
                        if (event.key === "Escape") {
                            event.preventDefault();
                            onClearSelection();
                            return;
                        }
                        const direction = {
                            ArrowLeft: [-1, 0], ArrowRight: [1, 0],
                            ArrowUp: [0, -1], ArrowDown: [0, 1],
                        }[event.key];
                        if (!direction) return;
                        event.preventDefault();
                        const positions = movablePositions(selection.elements);
                        if (!positions.size) return;
                        const step = event.shiftKey ? 10 : 1;
                        onElementMove(selection.sceneId, translateElements(positions, {
                            x: direction[0] * step * 100 / width,
                            y: direction[1] * step * 100 / height,
                        }));
                    }}
                    onPointerDown={startElementMove}
                    onPointerMove={moveElement}
                    onPointerUp={moveElement}
                    onLostPointerCapture={(event) => {
                        if (move.current?.pointerId !== event.pointerId) return;
                        move.current = null;
                        setIsMovingElement(false);
                        setGuides({ x: false, y: false });
                    }}
                    onDragStart={(event) => {
                        if (event.target instanceof Element && event.target.closest("[data-scene-element]")) {
                            event.preventDefault();
                        }
                    }}
                    onDragOver={handleDragOver}
                    onDragLeave={(event) => {
                        if (event.relatedTarget instanceof Node &&
                            event.currentTarget.contains(event.relatedTarget)) return;
                        setIsDropTarget(false);
                    }}
                    onDrop={handleDrop}
                    style={{
                        aspectRatio:
                            `${width} / ${height}`,

                        width: fitWidth,
                    }}
                >
                    {guides.x && <span className="canvas-guide canvas-guide--vertical" aria-hidden="true" />}
                    {guides.y && <span className="canvas-guide canvas-guide--horizontal" aria-hidden="true" />}
                    {hasScenes ? (
                        <LivePreview
                            key={projectId}
                            projectId={projectId}
                            config={config}
                            audioManifest={audioManifest}
                        />
                    ) : (
                        <div className="preview-empty">
                            <Clapperboard size={36} />

                            <strong>No scenes available</strong>

                            <span>
                                Add a scene to begin.
                            </span>
                        </div>
                    )}
                </div>
            </div>
            </div>
            {selection?.elements.length === 1 && !selection.element.locked && selectedNode?.isConnected &&
                selectedNode.dataset.sceneElement === selection.element.id &&
                selectedNode.closest("[data-scene-id]")?.getAttribute("data-scene-id") === selection.sceneId &&
                createPortal(
                    <TransformHandles key={`${selection.sceneId}/${selection.element.id}`}
                        element={selectedNode}
                        compositionWidth={width}
                        transform={selection.element.transform}
                        onChange={(transform) => onElementTransform(selection.sceneId, selection.element.id, transform)} />,
                    selectedNode
                )}
            {/* Custom playback controls */}
            <PlaybackControls />

            {/* Playback information */}
            <div className="preview-controls">

                <div className="preview-live-status">
                    <span className="preview-live-dot" />

                    Live Preview
                </div>

                <div className="preview-options">
                    <label className="preview-zoom">
                        Zoom
                        <select value={zoom} onChange={(event) => setZoom(Number(event.target.value))}>
                            <option value={0.5}>50%</option>
                            <option value={1}>Fit</option>
                            <option value={1.5}>150%</option>
                            <option value={2}>200%</option>
                            <option value={3}>300%</option>
                        </select>
                    </label>
                    <IconButton
                        icon={
                            isFullscreen
                                ? <Minimize size={18} />
                                : <Maximize size={18} />
                        }
                        label={
                            isFullscreen
                                ? "Exit fullscreen"
                                : "Enter fullscreen"
                        }
                        onClick={toggleFullscreen}
                        disabled={
                            !document.fullscreenEnabled
                        }
                    />
                </div>
            </div>

            {/* Preview footer */}
            <div className="preview-information">
                <span>
                    {width} × {height}
                </span>

                <span>{fps} FPS</span>

                <span>
                    Remotion Player
                </span>

                {fullscreenError && (
                    <span role="alert">
                        {fullscreenError}
                    </span>
                )}
            </div>
        </div>
    );
}
