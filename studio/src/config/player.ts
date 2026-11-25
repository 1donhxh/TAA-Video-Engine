import type {
    PlayerState,
    PlaybackRate,
} from "../types/player";

export const PLAYER_CONFIG = {
    defaultWidth: 720,
    defaultHeight: 1280,
    defaultFps: 30,

    autoPlay: false,
    loop: false,

    defaultVolume: 1,
    defaultMuted: false,

    defaultPlaybackRate: 1,

    minimumDurationInFrames: 1,

    seekStepSeconds: 5,

    showNativeControls: false,

    allowFullscreen: true,

    numberOfSharedAudioTags: 5,
} as const;

export const PLAYBACK_RATES: readonly PlaybackRate[] = [
    0.25,
    0.5,
    0.75,
    1,
    1.25,
    1.5,
    2,
];

export const DEFAULT_PLAYER_STATE: PlayerState = {
    status: "idle",

    currentFrame: 0,

    durationInFrames:
        PLAYER_CONFIG.minimumDurationInFrames,

    fps: PLAYER_CONFIG.defaultFps,

    volume: PLAYER_CONFIG.defaultVolume,

    muted: PLAYER_CONFIG.defaultMuted,

    loop: PLAYER_CONFIG.loop,

    playbackRate:
        PLAYER_CONFIG.defaultPlaybackRate,

    error: null,
};