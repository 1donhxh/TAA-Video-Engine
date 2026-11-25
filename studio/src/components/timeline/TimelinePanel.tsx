import { useEffect, useRef, useState } from "react";

import {
    Film,
    Mic,
    Music,
    AudioLines,
    ZoomIn,
    ZoomOut,
} from "lucide-react";

import Panel from "../ui/Panel";
import IconButton from "../ui/IconButton";

import type { SidebarScene } from "../layout/SceneSidebar";

type TimelinePanelProps = {
    scenes: SidebarScene[];
    selectedSceneId: string | null;
    onSelectScene: (id: string) => void;
};

export default function TimelinePanel({
    scenes,
    selectedSceneId,
    onSelectScene,
}: TimelinePanelProps) {
    const [zoom, setZoom] = useState(1);

    const timelineScrollRef =
        useRef<HTMLDivElement>(null);

    const selectedBlockRef =
        useRef<HTMLButtonElement>(null);

    // Automatically scroll to the selected scene
    useEffect(() => {
        const container = timelineScrollRef.current;
        const block = selectedBlockRef.current;

        if (!container || !block) return;

        const containerRect =
            container.getBoundingClientRect();

        const blockRect =
            block.getBoundingClientRect();

        const labels =
            container.querySelector(".timeline-labels");

        const labelWidth =
            labels?.getBoundingClientRect().width ?? 0;

        const visibleLeft =
            containerRect.left + labelWidth;

        const visibleRight =
            containerRect.left + container.clientWidth;

        const availableWidth =
            visibleRight - visibleLeft;

        if (availableWidth <= 0) return;

        if (blockRect.left < visibleLeft) {
            container.scrollLeft +=
                blockRect.left - visibleLeft - 8;
        } else if (blockRect.right > visibleRight) {
            container.scrollLeft +=
                blockRect.width > availableWidth
                    ? blockRect.left - visibleLeft
                    : blockRect.right - visibleRight + 8;
        }
    }, [selectedSceneId, scenes, zoom]);

    // Calculate scene positions
    let elapsed = 0;

    const timelineScenes = scenes.map((scene) => {
        const start = elapsed;

        elapsed += scene.durationInSeconds;

        return {
            ...scene,
            start,
            end: elapsed,
        };
    });

    // Calculate timeline dimensions
    const totalDuration = elapsed;

    const pixelsPerSecond = 20 * zoom;

    const timelineWidth = Math.max(
        300,
        totalDuration * pixelsPerSecond
    );

    // Determine selected scene
    const selectedScene = timelineScenes.find(
        (scene) => scene.id === selectedSceneId
    );

    const playhead = selectedScene?.start ?? 0;

    // Generate timeline ruler ticks
    const tickInterval = zoom >= 2 ? 2 : 5;

    const ticks = Array.from(
        {
            length:
                Math.floor(
                    totalDuration / tickInterval
                ) + 1,
        },
        (_, index) => index * tickInterval
    );

    // Format seconds as MM:SS
    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);

        const remaining = Math.floor(seconds % 60);

        return `${String(minutes).padStart(
            2,
            "0"
        )}:${String(remaining).padStart(2, "0")}`;
    };

    return (
        <Panel
            title="Timeline"
            className="timeline-panel"
            actions={
                <div className="timeline-toolbar">
                    <span className="timeline-duration">
                        {formatTime(playhead)} /{" "}
                        {formatTime(totalDuration)}
                    </span>

                    <IconButton
                        icon={<ZoomOut size={16} />}
                        label="Zoom out"
                        disabled={zoom <= 0.5}
                        onClick={() =>
                            setZoom((value) =>
                                Math.max(
                                    0.5,
                                    value - 0.25
                                )
                            )
                        }
                    />

                    <span className="timeline-zoom">
                        {Math.round(zoom * 100)}%
                    </span>

                    <IconButton
                        icon={<ZoomIn size={16} />}
                        label="Zoom in"
                        disabled={zoom >= 3}
                        onClick={() =>
                            setZoom((value) =>
                                Math.min(
                                    3,
                                    value + 0.25
                                )
                            )
                        }
                    />
                </div>
            }
        >
            <div
                ref={timelineScrollRef}
                className="timeline-scroll"
            >
                <div className="timeline-layout">

                    {/* Track labels */}
                    <div className="timeline-labels">
                        <div className="timeline-ruler-label">
                            Tracks
                        </div>

                        <div className="timeline-track-label">
                            <Film size={15} />
                            <span>Video</span>
                        </div>

                        <div className="timeline-track-label">
                            <Mic size={15} />
                            <span>Narration</span>
                        </div>

                        <div className="timeline-track-label">
                            <Music size={15} />
                            <span>Music</span>
                        </div>

                        <div className="timeline-track-label">
                            <AudioLines size={15} />
                            <span>SFX</span>
                        </div>
                    </div>

                    {/* Timeline content */}
                    <div
                        className="timeline-content"
                        style={{
                            width: timelineWidth,
                        }}
                    >
                        {/* Time ruler */}
                        <div className="timeline-ruler">
                            {ticks.map((tick) => (
                                <div
                                    key={tick}
                                    className="timeline-tick"
                                    style={{
                                        left:
                                            tick *
                                            pixelsPerSecond,
                                    }}
                                >
                                    <span>
                                        {formatTime(tick)}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Video track */}
                        <div className="timeline-track">
                            {timelineScenes.map(
                                (scene, index) => (
                                    <button
                                        key={scene.id}
                                        ref={
                                            scene.id ===
                                            selectedSceneId
                                                ? selectedBlockRef
                                                : undefined
                                        }
                                        type="button"
                                        aria-pressed={
                                            scene.id ===
                                            selectedSceneId
                                        }
                                        aria-label={
                                            `Scene ${index + 1}: ${scene.name}`
                                        }
                                        className={`timeline-scene ${
                                            scene.id ===
                                            selectedSceneId
                                                ? "timeline-scene--selected"
                                                : ""
                                        }`}
                                        style={{
                                            left:
                                                scene.start *
                                                pixelsPerSecond,

                                            width:
                                                scene.durationInSeconds *
                                                pixelsPerSecond,
                                        }}
                                        onClick={() =>
                                            onSelectScene(
                                                scene.id
                                            )
                                        }
                                        title={`${scene.name} — ${scene.durationInSeconds}s`}
                                    >
                                        <span>
                                            {index + 1}.{" "}
                                            {scene.name}
                                        </span>
                                    </button>
                                )
                            )}
                        </div>

                        {/* Narration track */}
                        <div className="timeline-track">
                            <span className="timeline-empty-track">
                                No narration
                            </span>
                        </div>

                        {/* Background music track */}
                        <div className="timeline-track">
                            <span className="timeline-empty-track">
                                No background music
                            </span>
                        </div>

                        {/* Sound effects track */}
                        <div className="timeline-track">
                            <span className="timeline-empty-track">
                                No sound effects
                            </span>
                        </div>

                        {/* Timeline playhead */}
                        <div
                            className="timeline-playhead"
                            style={{
                                left:
                                    playhead *
                                    pixelsPerSecond,
                            }}
                        />
                    </div>
                </div>
            </div>
        </Panel>
    );
}