
import { memo } from "react";

import {
    Play,
    Pause,
    SkipBack,
    SkipForward,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
    Volume2,
    VolumeX,
    Repeat,
} from "lucide-react";

import IconButton from "../ui/IconButton";
import PlaybackScrubber from "./PlaybackScrubber";

import { usePlaybackStore } from "../../store/playbackStore";
import { playerController } from "../../store/playerController";

import {
    selectIsPlaying,
    selectTimecode,
    selectFormattedDuration,
    selectVolume,
    selectMuted,
    selectLoop,
    selectPlaybackRate,
} from "../../store/playbackSelectors";

import { PLAYBACK_RATES } from "../../config/player";

import type { PlaybackRate } from "../../types/player";

// Isolate frame-dependent updates from the main controls.
const PlaybackTimeDisplay = memo(
    function PlaybackTimeDisplay() {
        const timecode = usePlaybackStore(
            selectTimecode
        );

        const duration = usePlaybackStore(
            selectFormattedDuration
        );

        return (
            <div className="playback-time-display">
                <strong>{timecode}</strong>

                <span>
                    Duration: {duration}
                </span>
            </div>
        );
    }
);

// Transport controls only update when playback status changes.
const TransportControls = memo(
    function TransportControls({
        disabled,
    }: {
        disabled: boolean;
    }) {
        const isPlaying = usePlaybackStore(
            selectIsPlaying
        );

        return (
            <div className="playback-transport">
                <IconButton
                    icon={<SkipBack size={17} />}
                    label="Go to start"
                    onClick={() =>
                        playerController.goToStart()
                    }
                    disabled={disabled}
                />

                <IconButton
                    icon={<ChevronLeft size={17} />}
                    label="Previous frame"
                    onClick={() =>
                        playerController.previousFrame()
                    }
                    disabled={disabled}
                />

                <button
                    type="button"
                    className="playback-primary-button"
                    aria-label={
                        isPlaying ? "Pause" : "Play"
                    }
                    title={
                        isPlaying ? "Pause" : "Play"
                    }
                    onClick={(event) =>
                        playerController.togglePlayback(event)
                    }
                    disabled={disabled}
                >
                    {isPlaying ? (
                        <Pause size={21} />
                    ) : (
                        <Play size={21} />
                    )}
                </button>

                <IconButton
                    icon={<ChevronRight size={17} />}
                    label="Next frame"
                    onClick={() =>
                        playerController.nextFrame()
                    }
                    disabled={disabled}
                />

                <IconButton
                    icon={<SkipForward size={17} />}
                    label="Go to end"
                    onClick={() =>
                        playerController.goToEnd()
                    }
                    disabled={disabled}
                />
            </div>
        );
    }
);

// Volume controls subscribe only to audio-related state.
const VolumeControls = memo(
    function VolumeControls({
        disabled,
    }: {
        disabled: boolean;
    }) {
        const volume = usePlaybackStore(
            selectVolume
        );

        const muted = usePlaybackStore(
            selectMuted
        );

        return (
            <div className="playback-volume">
                <IconButton
                    icon={
                        muted
                            ? <VolumeX size={17} />
                            : <Volume2 size={17} />
                    }
                    label={
                        muted ? "Unmute" : "Mute"
                    }
                    onClick={() =>
                        playerController.toggleMuted()
                    }
                    disabled={disabled}
                />

                <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={muted ? 0 : volume}
                    aria-label="Playback volume"
                    disabled={disabled}
                    onChange={(event) => {
                        const nextVolume =
                            Number(event.target.value);

                        if (muted && nextVolume > 0) {
                            playerController.toggleMuted();
                        }

                        playerController.setVolume(
                            nextVolume
                        );
                    }}
                />

                <span>
                    {Math.round(
                        (muted ? 0 : volume) * 100
                    )}%
                </span>
            </div>
        );
    }
);

// Playback settings update only when loop or speed changes.
const PlaybackSettings = memo(
    function PlaybackSettings({
        disabled,
    }: {
        disabled: boolean;
    }) {
        const loop = usePlaybackStore(
            selectLoop
        );

        const playbackRate = usePlaybackStore(
            selectPlaybackRate
        );

        return (
            <div className="playback-settings">
                <IconButton
                    icon={<Repeat size={17} />}
                    label={
                        loop
                            ? "Disable looping"
                            : "Enable looping"
                    }
                    active={loop}
                    aria-pressed={loop}
                    onClick={() =>
                        playerController.toggleLoop()
                    }
                    disabled={disabled}
                />

                <select
                    className="playback-speed-select"
                    value={playbackRate}
                    aria-label="Playback speed"
                    disabled={disabled}
                    onChange={(event) =>
                        playerController.setPlaybackRate(
                            Number(
                                event.target.value
                            ) as PlaybackRate
                        )
                    }
                >
                    {PLAYBACK_RATES.map((rate) => (
                        <option
                            key={rate}
                            value={rate}
                        >
                            {rate}x
                        </option>
                    ))}
                </select>
            </div>
        );
    }
);

const MemoizedPlaybackScrubber = memo(
    PlaybackScrubber
);

// Main panel no longer subscribes to frame changes.
const PlaybackControls = memo(
    function PlaybackControls() {
        const projectId = usePlaybackStore(
            (state) => state.projectId
        );

        const hasError = usePlaybackStore(
            (state) => state.status === "error"
        );

        const disabled = !projectId || hasError;

        return (
            <div className="custom-playback">
                <MemoizedPlaybackScrubber />

                <div className="playback-main-row">
                    <PlaybackTimeDisplay />

                    <TransportControls
                        disabled={disabled}
                    />

                    <IconButton
                        className="playback-restart"
                        icon={<RotateCcw size={16} />}
                        label="Restart playback"
                        onClick={(event) =>
                            playerController.restart(event)
                        }
                        disabled={disabled}
                    />
                </div>

                <div className="playback-secondary-row">
                    <VolumeControls
                        disabled={disabled}
                    />

                    <PlaybackSettings
                        disabled={disabled}
                    />
                </div>
            </div>
        );
    }
);

export default PlaybackControls;
