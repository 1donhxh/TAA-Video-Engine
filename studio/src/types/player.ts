export type PlaybackStatus =
    | "idle"
    | "playing"
    | "paused"
    | "ended"
    | "error";

export type PlaybackRate =
    | 0.25
    | 0.5
    | 0.75
    | 1
    | 1.25
    | 1.5
    | 2;

export type PlayerState = {
    status: PlaybackStatus;
    currentFrame: number;
    durationInFrames: number;
    fps: number;
    volume: number;
    muted: boolean;
    loop: boolean;
    playbackRate: PlaybackRate;
    error: string | null;
};

export type PlayerDimensions = {
    width: number;
    height: number;
};

export type PlayerConfiguration = {
    dimensions: PlayerDimensions;
    fps: number;
    durationInFrames: number;
    initialFrame: number;
    autoPlay: boolean;
    loop: boolean;
    volume: number;
    muted: boolean;
    playbackRate: PlaybackRate;
};