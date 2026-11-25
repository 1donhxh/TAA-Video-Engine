import {
    useEffect,
    useRef,
    useState,
} from "react";

import type {
    PointerEvent as ReactPointerEvent,
    KeyboardEvent as ReactKeyboardEvent,
    RefObject,
} from "react";

import {
    Film,
    Mic,
    Music,
    AudioLines,
    ZoomIn,
    ZoomOut,
    LocateFixed,
    Scissors,
    Volume2,
} from "lucide-react";

import Panel from "../ui/Panel";
import IconButton from "../ui/IconButton";
import ElementClip from "./ElementClip";
import NarrationWaveform from "./NarrationWaveform";
import type { ClipTiming } from "./ElementClip";
import { elementsByLayer } from "../../utils/elementLayers";
import { getElementDisplayName } from "../../utils/elementFactory";

import type { SceneElement, TimelineScene } from "@engine/types/scene";
import type { AudioConfig } from "@engine/types/audio";
import { recordedNarrationFrames } from "@engine/audio/recordedNarrationFrames";
import { canSplitClip } from "../../utils/splitElementClip";

import { usePlaybackStore } from "../../store/playbackStore";
import { playerController } from "../../store/playerController";

type TimelinePanelProps = {
    timeline: TimelineScene[];
    fps: number;
    selectedSceneId: string | null;
    onSelectScene: (id: string) => void;
    selectedElementIds: string[];
    onSelectElement: (sceneId: string, elementId: string, frame: number) => void;
    onChangeElementTiming: (sceneId: string, elementId: string, timing: ClipTiming) => void;
    onSplitElement: (sceneId: string, elementId: string, globalFrame: number) => void;
    audio?: AudioConfig;
    onOpenAudio: () => void;
};

type PlayheadProps = {
    fps: number;
    scale: number;
    followPlayback: boolean;
    isScrubbing: boolean;
    scrollRef: RefObject<HTMLDivElement | null>;
};

function formatTime(seconds: number) {
    const safeSeconds = Math.max(0, seconds);

    const minutes = Math.floor(safeSeconds / 60);
    const remaining = Math.floor(safeSeconds % 60);

    return `${String(minutes).padStart(2, "0")}:${String(
        remaining
    ).padStart(2, "0")}`;
}

function Playhead({
    fps,
    scale,
    followPlayback,
    isScrubbing,
    scrollRef,
}: PlayheadProps) {
    const frame = usePlaybackStore(
        (state) => state.currentFrame
    );

    const isPlaying = usePlaybackStore(
        (state) => state.status === "playing"
    );

    const playheadRef = useRef<HTMLDivElement>(null);

    const position = (frame / fps) * scale;

    useEffect(() => {
        if (
            !followPlayback ||
            !isPlaying ||
            isScrubbing
        ) {
            return;
        }

        const container = scrollRef.current;
        const playhead = playheadRef.current;

        if (!container || !playhead) return;

        const containerRect =
            container.getBoundingClientRect();

        const playheadRect =
            playhead.getBoundingClientRect();

        const labels = container.querySelector(
            ".timeline-labels"
        );

        const labelWidth =
            labels?.getBoundingClientRect().width ?? 0;

        const visibleLeft =
            containerRect.left + labelWidth;

        const visibleRight =
            containerRect.left + container.clientWidth;

        const availableWidth =
            visibleRight - visibleLeft;

        if (availableWidth <= 0) return;

        const margin = Math.min(
            40,
            availableWidth / 4
        );

        if (playheadRect.left > visibleRight - margin) {
            container.scrollLeft +=
                playheadRect.left -
                visibleRight +
                margin;
        } else if (
            playheadRect.left < visibleLeft
        ) {
            container.scrollLeft +=
                playheadRect.left -
                visibleLeft -
                margin;
        }
    }, [
        position,
        followPlayback,
        isPlaying,
        isScrubbing,
        scrollRef,
    ]);

    return (
        <div
            ref={playheadRef}
            className="timeline-playhead"
            style={{ left: position }}
            aria-hidden="true"
        />
    );
}

function SplitClipButton({ entry, element, onSplit }: {
    entry: TimelineScene;
    element: SceneElement;
    onSplit: TimelinePanelProps["onSplitElement"];
}) {
    const enabled = usePlaybackStore((state) =>
        canSplitClip(element, state.currentFrame - entry.startFrame, entry.durationInFrames)
    );
    return <IconButton
        icon={<Scissors size={16} />}
        label="Split selected clip at playhead"
        disabled={!enabled}
        onClick={() => onSplit(entry.scene.id, element.id, usePlaybackStore.getState().currentFrame)}
    />;
}

function TimelineTimeDisplay({
    fps,
    totalDuration,
}: {
    fps: number;
    totalDuration: number;
}) {
    const seconds = usePlaybackStore(
        (state) =>
            Math.floor(state.currentFrame / fps)
    );

    return (
        <span className="timeline-duration">
            {formatTime(seconds)} /{" "}
            {formatTime(totalDuration)}
        </span>
    );
}

type TimelineRulerProps = {
    fps: number;
    pixelsPerSecond: number;
    totalFrames: number;
    ticks: number[];
    onScrubbingChange: (value: boolean) => void;
};

function TimelineRuler({
    fps,
    pixelsPerSecond,
    totalFrames,
    ticks,
    onScrubbingChange,
}: TimelineRulerProps) {
    const currentFrame = usePlaybackStore(
        (state) => state.currentFrame
    );

    const projectId = usePlaybackStore(
        (state) => state.projectId
    );

    const hasError = usePlaybackStore(
        (state) => state.status === "error"
    );

    const activePointer = useRef<number | null>(
        null
    );

    const lastFrame = Math.max(
        0,
        totalFrames - 1
    );

    const disabled =
        !projectId ||
        hasError ||
        totalFrames <= 1;

    const seekToFrame = (frame: number) => {
        if (disabled) return;

        const safeFrame = Math.max(
            0,
            Math.min(lastFrame, Math.round(frame))
        );

        playerController.seekToFrame(safeFrame);
    };

    const seekFromPointer = (
        event: ReactPointerEvent<HTMLDivElement>
    ) => {
        const rect =
            event.currentTarget.getBoundingClientRect();

        const x = event.clientX - rect.left;

        const seconds = x / pixelsPerSecond;

        seekToFrame(seconds * fps);
    };

    const handlePointerDown = (
        event: ReactPointerEvent<HTMLDivElement>
    ) => {
        if (
            disabled ||
            event.button !== 0 ||
            activePointer.current !== null
        ) {
            return;
        }

        event.preventDefault();

        event.currentTarget.focus({
            preventScroll: true,
        });

        activePointer.current = event.pointerId;

        event.currentTarget.setPointerCapture(
            event.pointerId
        );

        onScrubbingChange(true);

        playerController.pause();

        seekFromPointer(event);
    };

    const handlePointerMove = (
        event: ReactPointerEvent<HTMLDivElement>
    ) => {
        if (
            activePointer.current !== event.pointerId
        ) {
            return;
        }

        seekFromPointer(event);
    };

    const finishScrubbing = (
        event: ReactPointerEvent<HTMLDivElement>
    ) => {
        if (
            activePointer.current !== event.pointerId
        ) {
            return;
        }

        activePointer.current = null;

        if (
            event.currentTarget.hasPointerCapture(
                event.pointerId
            )
        ) {
            event.currentTarget.releasePointerCapture(
                event.pointerId
            );
        }

        onScrubbingChange(false);
    };

    const handleKeyDown = (
        event: ReactKeyboardEvent<HTMLDivElement>
    ) => {
        if (disabled) return;

        let targetFrame: number;

        const frameStep = event.shiftKey
            ? Math.max(1, Math.round(fps))
            : 1;

        switch (event.key) {
            case "ArrowLeft":
                targetFrame =
                    currentFrame - frameStep;
                break;

            case "ArrowRight":
                targetFrame =
                    currentFrame + frameStep;
                break;

            case "Home":
                targetFrame = 0;
                break;

            case "End":
                targetFrame = lastFrame;
                break;

            default:
                return;
        }

        event.preventDefault();
        event.stopPropagation();

        playerController.pause();

        seekToFrame(targetFrame);
    };

    return (
        <div
            className={`timeline-ruler timeline-ruler--interactive ${
                disabled
                    ? "timeline-ruler--disabled"
                    : ""
            }`}
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-label="Timeline playback position"
            aria-valuemin={0}
            aria-valuemax={lastFrame}
            aria-valuenow={Math.min(
                currentFrame,
                lastFrame
            )}
            aria-valuetext={`${(
                currentFrame / fps
            ).toFixed(2)} seconds`}
            aria-disabled={disabled}
            aria-orientation="horizontal"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishScrubbing}
            onPointerCancel={finishScrubbing}
            onLostPointerCapture={finishScrubbing}
            onKeyDown={handleKeyDown}
        >
            {ticks.map((tick) => (
                <div
                    key={tick}
                    className="timeline-tick"
                    style={{
                        left:
                            tick * pixelsPerSecond,
                    }}
                >
                    <span>
                        {formatTime(tick)}
                    </span>
                </div>
            ))}
        </div>
    );
}

export default function TimelinePanel({
    timeline,
    fps,
    selectedSceneId,
    onSelectScene,
    selectedElementIds,
    onSelectElement,
    onChangeElementTiming,
    onSplitElement,
    audio,
    onOpenAudio,
}: TimelinePanelProps) {
    const [zoom, setZoom] = useState(1);

    const [followPlayback, setFollowPlayback] =
        useState(true);

    const [isScrubbing, setIsScrubbing] =
        useState(false);

    const timelineScrollRef =
        useRef<HTMLDivElement>(null);

    const selectedBlockRef =
        useRef<HTMLButtonElement>(null);

    const totalFrames =
        timeline[timeline.length - 1]?.endFrame ?? 0;

    const totalDuration = totalFrames / fps;

    const pixelsPerSecond = 20 * zoom;
    const activeEntry = timeline.find((entry) => entry.scene.id === selectedSceneId);
    const hasNarration = timeline.some(({ scene }) => scene.recordedNarration);
    const hasEffects = timeline.some(({ scene }) => scene.soundEffects?.length);
    const music = audio?.music;
    const elementTracks = activeEntry ? elementsByLayer(activeEntry.scene.elements).reverse() : [];
    const splitTarget = selectedElementIds.length === 1
        ? elementTracks.find((element) => element.id === selectedElementIds[0])
        : undefined;

    const timelineWidth = Math.max(
        300,
        totalDuration * pixelsPerSecond
    );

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

    // Scroll to a selected scene when not playing
    // or actively scrubbing.
    useEffect(() => {
        const playback =
            usePlaybackStore.getState();

        if (
            playback.status === "playing" ||
            isScrubbing
        ) {
            return;
        }

        const container = timelineScrollRef.current;
        const block = selectedBlockRef.current;

        if (!container || !block) return;

        const containerRect =
            container.getBoundingClientRect();

        const blockRect =
            block.getBoundingClientRect();

        const labels = container.querySelector(
            ".timeline-labels"
        );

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
        } else if (
            blockRect.right > visibleRight
        ) {
            container.scrollLeft +=
                blockRect.width > availableWidth
                    ? blockRect.left - visibleLeft
                    : blockRect.right - visibleRight + 8;
        }
    }, [
        selectedSceneId,
        timeline,
        zoom,
        isScrubbing,
    ]);

    return (
        <Panel
            title="Timeline"
            className="timeline-panel"
            actions={
                <div className="timeline-toolbar">
                    <IconButton icon={<Volume2 size={16} />} label="Audio settings" onClick={onOpenAudio} />
                    <TimelineTimeDisplay
                        fps={fps}
                        totalDuration={totalDuration}
                    />

                    {activeEntry && splitTarget &&
                        <SplitClipButton entry={activeEntry} element={splitTarget} onSplit={onSplitElement} />}

                    <IconButton
                        icon={<LocateFixed size={16} />}
                        label={
                            followPlayback
                                ? "Disable follow playback"
                                : "Enable follow playback"
                        }
                        active={followPlayback}
                        aria-pressed={followPlayback}
                        onClick={() =>
                            setFollowPlayback(
                                (value) => !value
                            )
                        }
                    />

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

                        {elementTracks.map((element) => {
                            const name = element.name || getElementDisplayName(element);
                            return <div key={element.id} className="timeline-track-label timeline-element-label" title={name}>
                                <span>{element.locked ? "🔒 " : ""}{name}</span>
                            </div>;
                        })}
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
                        className={`timeline-content ${
                            isScrubbing
                                ? "timeline-content--scrubbing"
                                : ""
                        }`}
                        style={{
                            width: timelineWidth,
                        }}
                    >
                        {/* Interactive time ruler */}
                        <TimelineRuler
                            fps={fps}
                            pixelsPerSecond={
                                pixelsPerSecond
                            }
                            totalFrames={totalFrames}
                            ticks={ticks}
                            onScrubbingChange={
                                setIsScrubbing
                            }
                        />

                        {/* Video track */}
                        <div className="timeline-track">
                            {timeline.map(
                                (
                                    {
                                        scene,
                                        startFrame,
                                        durationInFrames,
                                    },
                                    index
                                ) => (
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
                                        aria-label={`Scene ${
                                            index + 1
                                        }: ${scene.name}`}
                                        className={`timeline-scene ${
                                            scene.id ===
                                            selectedSceneId
                                                ? "timeline-scene--selected"
                                                : ""
                                        }`}
                                        style={{
                                            left:
                                                (startFrame /
                                                    fps) *
                                                pixelsPerSecond,

                                            width:
                                                (durationInFrames /
                                                    fps) *
                                                pixelsPerSecond,
                                        }}
                                        onClick={() =>
                                            onSelectScene(
                                                scene.id
                                            )
                                        }
                                        title={`${scene.name} - ${(
                                            durationInFrames /
                                            fps
                                        ).toFixed(2)}s`}
                                    >
                                        <span>
                                            {index + 1}.{" "}
                                            {scene.name}
                                        </span>
                                    </button>
                                )
                            )}
                        </div>

                        {activeEntry && elementTracks.map((element) => (
                            <ElementClip key={`${activeEntry.scene.id}/${element.id}`}
                                element={element} entry={activeEntry}
                                selected={selectedElementIds.includes(element.id)}
                                pixelsPerFrame={pixelsPerSecond / fps}
                                onSelect={(frame) => onSelectElement(activeEntry.scene.id, element.id, frame)}
                                onChange={(timing) => onChangeElementTiming(activeEntry.scene.id, element.id, timing)} />
                        ))}

                        {/* Narration track */}
                        <div className="timeline-track">
                            {hasNarration ? timeline.map(({ scene, startFrame, durationInFrames }) => {
                                const recording = scene.recordedNarration;
                                if (!recording) return null;
                                const { from, to } = recordedNarrationFrames(recording, fps);
                                const visibleDuration = Math.min(durationInFrames, to - from) / fps;
                                return <button key={scene.id} type="button"
                                    className={`timeline-scene timeline-audio-clip has-waveform${audio?.narration?.enabled === false ? " is-muted" : ""}`}
                                    style={{
                                        left: startFrame / fps * pixelsPerSecond,
                                        width: visibleDuration * pixelsPerSecond,
                                    }}
                                    title={recording.name} onClick={() => { onSelectScene(scene.id); onOpenAudio(); }}>
                                    <span>{recording.name}</span>
                                    <NarrationWaveform src={recording.src} start={from / fps} duration={visibleDuration} />
                                </button>;
                            }) : <span className="timeline-empty-track">No recorded narration</span>}
                        </div>

                        {/* Background music track */}
                        <div className="timeline-track">
                            {music?.src ? <button type="button"
                                className={`timeline-scene timeline-audio-clip${music.enabled === false ? " is-muted" : ""}`}
                                style={{ left: 0, width: (music.loop === false && music.durationInSeconds
                                    ? Math.min(totalDuration, music.durationInSeconds) : totalDuration) * pixelsPerSecond }}
                                onClick={onOpenAudio}><span>{music.name ?? music.src.split("/").pop()}{music.loop !== false ? " · Loop" : ""}</span></button>
                                : <span className="timeline-empty-track">No background music</span>}
                        </div>

                        {/* Sound effects track */}
                        <div className="timeline-track">
                            {hasEffects ? timeline.flatMap(({ scene, startFrame, durationInFrames }) =>
                                (scene.soundEffects ?? []).filter((effect) => (effect.start ?? 0) < durationInFrames).map((effect) => {
                                    const name = effect.src.split("/").pop() ?? effect.id;
                                    return <button key={`${scene.id}/${effect.id}`} type="button"
                                        className={`timeline-sfx-marker${audio?.soundEffects?.enabled === false ? " is-muted" : ""}`}
                                        aria-label={`Sound effect: ${name}`} title={name}
                                        style={{ left: (startFrame + Math.max(0, effect.start ?? 0)) / fps * pixelsPerSecond }}
                                        onClick={() => { onSelectScene(scene.id); onOpenAudio(); }} />;
                                })
                            ) : <span className="timeline-empty-track">No sound effects</span>}
                        </div>

                        {/* Timeline playhead */}
                        <Playhead
                            fps={fps}
                            scale={pixelsPerSecond}
                            followPlayback={
                                followPlayback
                            }
                            isScrubbing={isScrubbing}
                            scrollRef={
                                timelineScrollRef
                            }
                        />
                    </div>
                </div>
            </div>
        </Panel>
    );
}
