import type { CSSProperties } from "react";

import { usePlaybackStore } from "../../store/playbackStore";

import { playerController } from "../../store/playerController";

import {
    selectCurrentFrame,
    selectDurationInFrames,
    selectFps,
    selectProgress,
    selectHasError,
} from "../../store/playbackSelectors";

import {
    formatFrameTimecode,
    framesToSeconds,
} from "../../utils/playerUtils";

export default function PlaybackScrubber() {
    const currentFrame = usePlaybackStore(
        selectCurrentFrame
    );

    const durationInFrames = usePlaybackStore(
        selectDurationInFrames
    );

    const fps = usePlaybackStore(
        selectFps
    );

    const progress = usePlaybackStore(
        selectProgress
    );

    const hasError = usePlaybackStore(
        selectHasError
    );

    const projectId = usePlaybackStore(
        (state) => state.projectId
    );

    const lastFrame = Math.max(
        0,
        durationInFrames - 1
    );

    const disabled =
        !projectId ||
        hasError ||
        durationInFrames <= 1;

    const currentTime = framesToSeconds(
        currentFrame,
        fps
    );

    const totalTime = framesToSeconds(
        durationInFrames,
        fps
    );

    const seekToFrame = (frame: number) => {
        playerController.pause();
        playerController.seekToFrame(frame);
    };

    return (
        <div className="playback-scrubber">
            <div className="scrubber-time-row">
                <span className="scrubber-current-time">
                    {formatFrameTimecode(
                        currentFrame,
                        fps
                    )}
                </span>

                <span className="scrubber-frame-count">
                    Frame {currentFrame} / {lastFrame}
                </span>

                <span className="scrubber-total-time">
                    {totalTime.toFixed(2)}s
                </span>
            </div>

            <input
                className="scrubber-range"
                type="range"
                min={0}
                max={lastFrame}
                step={1}
                value={Math.min(
                    currentFrame,
                    lastFrame
                )}
                disabled={disabled}
                aria-label="Seek video"
                aria-valuetext={
                    `${currentTime.toFixed(2)} seconds, ` +
                    `frame ${currentFrame}`
                }
                style={{
                    "--scrubber-progress":
                        `${progress}%`,
                } as CSSProperties}
                onPointerDown={() => {
                    playerController.pause();
                }}
                onChange={(event) => {
                    seekToFrame(
                        Number(event.target.value)
                    );
                }}
            />
        </div>
    );
}