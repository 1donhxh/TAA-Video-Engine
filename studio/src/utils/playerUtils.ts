import type {
    DynamicVideoConfig,
} from "@engine/types/scene";

import {
    calculateTimeline,
    calculateTotalDuration,
} from "@engine/engine/calculateTimeline";

import type {
    PlayerConfiguration,
} from "../types/player";

import {
    PLAYER_CONFIG,
} from "../config/player";

export function clampFrame(
    frame: number,
    durationInFrames: number
): number {
    if (!Number.isFinite(frame)) {
        return 0;
    }

    const safeDuration =
        Number.isFinite(durationInFrames)
            ? Math.max(
                1,
                Math.floor(durationInFrames)
            )
            : 1;

    return Math.max(
        0,
        Math.min(
            Math.round(frame),
            safeDuration - 1
        )
    );
}

export function clampVolume(
    volume: number
): number {
    if (!Number.isFinite(volume)) {
        return PLAYER_CONFIG.defaultVolume;
    }

    return Math.max(
        0,
        Math.min(1, volume)
    );
}

export function framesToSeconds(
    frames: number,
    fps: number
): number {
    if (
        !Number.isFinite(frames) ||
        !Number.isFinite(fps) ||
        fps <= 0
    ) {
        return 0;
    }

    return Math.max(0, frames) / fps;
}

export function secondsToFrames(
    seconds: number,
    fps: number
): number {
    if (
        !Number.isFinite(seconds) ||
        !Number.isFinite(fps) ||
        fps <= 0
    ) {
        return 0;
    }

    return Math.max(
        0,
        Math.round(seconds * fps)
    );
}

export function formatPlaybackTime(
    seconds: number
): string {
    const safeSeconds =
        Number.isFinite(seconds)
            ? Math.max(0, seconds)
            : 0;

    const minutes = Math.floor(
        safeSeconds / 60
    );

    const remainingSeconds = Math.floor(
        safeSeconds % 60
    );

    return [
        String(minutes).padStart(2, "0"),
        String(remainingSeconds).padStart(2, "0"),
    ].join(":");
}

export function formatFrameTimecode(
    frame: number,
    fps: number
): string {
    const safeFrame =
        Number.isFinite(frame)
            ? Math.max(0, Math.floor(frame))
            : 0;

    const safeFps =
        Number.isFinite(fps) && fps >= 1
            ? Math.round(fps)
            : PLAYER_CONFIG.defaultFps;

    const totalSeconds = Math.floor(
        safeFrame / safeFps
    );

    const hours = Math.floor(
        totalSeconds / 3600
    );

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds = totalSeconds % 60;

    const remainingFrames =
        safeFrame % safeFps;

    return [
        hours,
        minutes,
        seconds,
        remainingFrames,
    ]
        .map((value) =>
            String(value).padStart(2, "0")
        )
        .join(":");
}

export function getPlaybackProgress(
    currentFrame: number,
    durationInFrames: number
): number {
    if (
        !Number.isFinite(durationInFrames) ||
        durationInFrames <= 1
    ) {
        return 0;
    }

    const safeFrame = clampFrame(
        currentFrame,
        durationInFrames
    );

    return (
        safeFrame /
        (Math.floor(durationInFrames) - 1)
    ) * 100;
}

export function getSceneStartFrame(
    config: DynamicVideoConfig,
    sceneId: string
): number | null {
    const timeline = calculateTimeline(config);

    const timelineScene = timeline.find(
        (item) => item.scene.id === sceneId
    );

    return timelineScene?.startFrame ?? null;
}

export function getSceneAtFrame(
    config: DynamicVideoConfig,
    frame: number
): string | null {
    if (!Number.isFinite(frame)) {
        return null;
    }

    const timeline = calculateTimeline(config);

    const timelineScene = timeline.find(
        (item) =>
            frame >= item.startFrame &&
            frame < item.endFrame
    );

    return timelineScene?.scene.id ?? null;
}

export function createPlayerConfiguration(
    config: DynamicVideoConfig
): PlayerConfiguration {
    const durationInFrames = Math.max(
        PLAYER_CONFIG.minimumDurationInFrames,
        calculateTotalDuration(config)
    );

    return {
        dimensions: {
            width: config.settings.width,
            height: config.settings.height,
        },

        fps: config.settings.fps,

        durationInFrames,

        initialFrame: 0,

        autoPlay: PLAYER_CONFIG.autoPlay,

        loop: PLAYER_CONFIG.loop,

        volume: PLAYER_CONFIG.defaultVolume,

        muted: PLAYER_CONFIG.defaultMuted,

        playbackRate:
            PLAYER_CONFIG.defaultPlaybackRate,
    };
}