import type {
    PlayerState,
} from "../types/player";

import {
    framesToSeconds,
    formatPlaybackTime,
    formatFrameTimecode,
    getPlaybackProgress,
} from "../utils/playerUtils";

export const selectPlaybackStatus = (
    state: PlayerState
) => state.status;

export const selectCurrentFrame = (
    state: PlayerState
) => state.currentFrame;

export const selectDurationInFrames = (
    state: PlayerState
) => state.durationInFrames;

export const selectFps = (
    state: PlayerState
) => state.fps;

export const selectIsPlaying = (
    state: PlayerState
) => state.status === "playing";

export const selectIsPaused = (
    state: PlayerState
) => state.status === "paused";

export const selectHasEnded = (
    state: PlayerState
) => state.status === "ended";

export const selectHasError = (
    state: PlayerState
) => state.status === "error";

export const selectError = (
    state: PlayerState
) => state.error;

export const selectCurrentTime = (
    state: PlayerState
) => framesToSeconds(
    state.currentFrame,
    state.fps
);

export const selectDurationInSeconds = (
    state: PlayerState
) => framesToSeconds(
    state.durationInFrames,
    state.fps
);

export const selectRemainingTime = (
    state: PlayerState
) => Math.max(
    0,
    selectDurationInSeconds(state) -
        selectCurrentTime(state)
);

export const selectFormattedCurrentTime = (
    state: PlayerState
) => formatPlaybackTime(
    selectCurrentTime(state)
);

export const selectFormattedDuration = (
    state: PlayerState
) => formatPlaybackTime(
    selectDurationInSeconds(state)
);

export const selectFormattedRemainingTime = (
    state: PlayerState
) => formatPlaybackTime(
    selectRemainingTime(state)
);

export const selectTimecode = (
    state: PlayerState
) => formatFrameTimecode(
    state.currentFrame,
    state.fps
);

export const selectProgress = (
    state: PlayerState
) => getPlaybackProgress(
    state.currentFrame,
    state.durationInFrames
);

export const selectVolume = (
    state: PlayerState
) => state.volume;

export const selectMuted = (
    state: PlayerState
) => state.muted;

export const selectEffectiveVolume = (
    state: PlayerState
) => state.muted
    ? 0
    : state.volume;

export const selectLoop = (
    state: PlayerState
) => state.loop;

export const selectPlaybackRate = (
    state: PlayerState
) => state.playbackRate;

export const selectCanSeekBackward = (
    state: PlayerState
) => state.currentFrame > 0;

export const selectCanSeekForward = (
    state: PlayerState
) => state.currentFrame <
    state.durationInFrames - 1;

export const selectIsAtStart = (
    state: PlayerState
) => state.currentFrame === 0;

export const selectIsAtEnd = (
    state: PlayerState
) => state.currentFrame >=
    state.durationInFrames - 1;