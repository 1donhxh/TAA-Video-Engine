import { useState } from "react";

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

    const totalDuration = elapsed;
    const pixelsPerSecond = 20 * zoom;
    const timelineWidth = Math.max(
        300,
        totalDuration * pixelsPerSecond
    );

    const selectedScene = timelineScenes.find(
        (scene) => scene.id === selectedSceneId
    );

    const playhead = selectedScene?.start ?? 0;

    const tickInterval = zoom >= 2 ? 2 : 5;

    const ticks = Array.from(
        {
            length:
                Math.floor(totalDuration / tickInterval) + 1,
        },
        (_, index) => index * tickInterval
    );

    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);

        return `${String(minutes).padStart(2, "0")}:${String(
            remaining
        ).padStart(2, "0")}`;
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
                                Math.max(0.5, value - 0.25)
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
                                Math.min(3, value + 0.25)
                            )
                        }
                    />
                </div>
            }
        >
            <div className="timeline-scroll">
                <div className="timeline-layout">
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

                    <div
                        className="timeline-content"
                        style={{ width: timelineWidth }}
                    >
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

                        <div className="timeline-track">
                            {timelineScenes.map(
                                (scene, index) => (
                                    <button
                                        key={scene.id}
                                        type="button"
                                        aria-pressed={
                                            scene.id ===
                                            selectedSceneId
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

                        <div className="timeline-track">
                            <span className="timeline-empty-track">
                                No narration
                            </span>
                        </div>

                        <div className="timeline-track">
                            <span className="timeline-empty-track">
                                No background music
                            </span>
                        </div>

                        <div className="timeline-track">
                            <span className="timeline-empty-track">
                                No sound effects
                            </span>
                        </div>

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