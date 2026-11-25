import { create } from "zustand";

import type {
    PlaybackStatus,
    PlaybackRate,
    PlayerState,
    PlayerConfiguration,
} from "../types/player";

import {
    DEFAULT_PLAYER_STATE,
    PLAYBACK_RATES,
    PLAYER_CONFIG,
} from "../config/player";

import {
    clampFrame,
    clampVolume,
    secondsToFrames,
} from "../utils/playerUtils";

type PlaybackStore = PlayerState & {
    projectId: string | null;

    initializePlayer: (
        projectId: string,
        configuration: PlayerConfiguration
    ) => void;

    resetPlayer: () => void;

    setStatus: (
        status: PlaybackStatus
    ) => void;

    setCurrentFrame: (
        frame: number
    ) => void;

    setDuration: (
        durationInFrames: number
    ) => void;

    setFps: (
        fps: number
    ) => void;

    play: () => void;

    pause: () => void;

    togglePlayback: () => void;

    restart: () => void;

    seekToFrame: (
        frame: number
    ) => void;

    seekToSeconds: (
        seconds: number
    ) => void;

    seekForward: (
        seconds?: number
    ) => void;

    seekBackward: (
        seconds?: number
    ) => void;

    nextFrame: () => void;

    previousFrame: () => void;

    goToStart: () => void;

    goToEnd: () => void;

    setVolume: (
        volume: number
    ) => void;

    setMuted: (
        muted: boolean
    ) => void;

    toggleMuted: () => void;

    setLoop: (
        loop: boolean
    ) => void;

    toggleLoop: () => void;

    setPlaybackRate: (
        rate: PlaybackRate
    ) => void;

    setError: (
        error: string | null
    ) => void;

    clearError: () => void;
};

export const usePlaybackStore =
    create<PlaybackStore>((set, get) => ({
        ...DEFAULT_PLAYER_STATE,

        projectId: null,

        // Initialize playback for a project
        initializePlayer: (
            projectId,
            configuration
        ) => {
            const durationInFrames =
                Number.isFinite(
                    configuration.durationInFrames
                )
                    ? Math.max(
                        1,
                        Math.floor(
                            configuration.durationInFrames
                        )
                    )
                    : 1;

            const fps =
                Number.isFinite(configuration.fps) &&
                configuration.fps > 0
                    ? configuration.fps
                    : PLAYER_CONFIG.defaultFps;

            set({
                projectId,

                status: "idle",

                currentFrame: clampFrame(
                    configuration.initialFrame,
                    durationInFrames
                ),

                durationInFrames,

                fps,

                volume: clampVolume(
                    configuration.volume
                ),

                muted: configuration.muted,

                loop: configuration.loop,

                playbackRate:
                    PLAYBACK_RATES.includes(
                        configuration.playbackRate
                    )
                        ? configuration.playbackRate
                        : 1,

                error: null,
            });
        },

        // Restore default playback state
        resetPlayer: () => {
            set({
                ...DEFAULT_PLAYER_STATE,
                projectId: null,
            });
        },

        // Update playback status
        setStatus: (status) => {
            set({ status });
        },

        // Synchronize the current frame
        setCurrentFrame: (frame) => {
            const { durationInFrames } = get();

            const currentFrame = clampFrame(
                frame,
                durationInFrames
            );

            if (
                currentFrame !== get().currentFrame
            ) {
                set({ currentFrame });
            }
        },

        // Update the total video duration
        setDuration: (durationInFrames) => {
            if (
                !Number.isFinite(durationInFrames) ||
                durationInFrames < 1
            ) {
                return;
            }

            const duration = Math.max(
                1,
                Math.floor(durationInFrames)
            );

            const state = get();

            set({
                durationInFrames: duration,

                currentFrame: clampFrame(
                    state.currentFrame,
                    duration
                ),

                status:
                    state.status === "ended"
                        ? "paused"
                        : state.status,
            });
        },

        // Update the project frame rate
        setFps: (fps) => {
            if (
                !Number.isFinite(fps) ||
                fps <= 0
            ) {
                return;
            }

            set({ fps });
        },

        // Playback controls
        play: () => {
            const state = get();

            if (
                !state.projectId ||
                state.status === "error"
            ) {
                return;
            }

            const shouldRestart =
                state.status === "ended" ||
                state.currentFrame >=
                    state.durationInFrames - 1;

            set({
                status: "playing",

                currentFrame: shouldRestart
                    ? 0
                    : state.currentFrame,
            });
        },

        pause: () => {
            if (get().status === "playing") {
                set({
                    status: "paused",
                });
            }
        },

        togglePlayback: () => {
            if (get().status === "playing") {
                get().pause();
            } else {
                get().play();
            }
        },

        restart: () => {
            if (
                !get().projectId ||
                get().status === "error"
            ) {
                return;
            }

            set({
                currentFrame: 0,
                status: "playing",
            });
        },

        // Seeking controls
        seekToFrame: (frame) => {
            const state = get();

            if (
                !state.projectId ||
                state.status === "error"
            ) {
                return;
            }

            const currentFrame = clampFrame(
                frame,
                state.durationInFrames
            );

            set({
                currentFrame,

                status:
                    state.status === "ended" ||
                    state.status === "idle"
                        ? "paused"
                        : state.status,
            });
        },

        seekToSeconds: (seconds) => {
            const { fps } = get();

            get().seekToFrame(
                secondsToFrames(seconds, fps)
            );
        },

        seekForward: (
            seconds = PLAYER_CONFIG.seekStepSeconds
        ) => {
            const {
                currentFrame,
                fps,
            } = get();

            const frames = secondsToFrames(
                seconds,
                fps
            );

            get().seekToFrame(
                currentFrame + frames
            );
        },

        seekBackward: (
            seconds = PLAYER_CONFIG.seekStepSeconds
        ) => {
            const {
                currentFrame,
                fps,
            } = get();

            const frames = secondsToFrames(
                seconds,
                fps
            );

            get().seekToFrame(
                currentFrame - frames
            );
        },

        nextFrame: () => {
            get().pause();

            get().seekToFrame(
                get().currentFrame + 1
            );
        },

        previousFrame: () => {
            get().pause();

            get().seekToFrame(
                get().currentFrame - 1
            );
        },

        goToStart: () => {
            get().pause();
            get().seekToFrame(0);
        },

        goToEnd: () => {
            get().pause();

            get().seekToFrame(
                get().durationInFrames - 1
            );
        },

        // Audio controls
        setVolume: (volume) => {
            set({
                volume: clampVolume(volume),
            });
        },

        setMuted: (muted) => {
            set({ muted });
        },

        toggleMuted: () => {
            set((state) => ({
                muted: !state.muted,
            }));
        },

        // Loop controls
        setLoop: (loop) => {
            set({ loop });
        },

        toggleLoop: () => {
            set((state) => ({
                loop: !state.loop,
            }));
        },

        // Playback speed
        setPlaybackRate: (rate) => {
            if (!PLAYBACK_RATES.includes(rate)) {
                return;
            }

            set({
                playbackRate: rate,
            });
        },

        // Error management
        setError: (error) => {
            const state = get();

            set({
                error,

                status: error
                    ? "error"
                    : state.status === "error"
                        ? "paused"
                        : state.status,
            });
        },

        clearError: () => {
            const state = get();

            set({
                error: null,

                status:
                    state.status === "error"
                        ? "paused"
                        : state.status,
            });
        },
    }));