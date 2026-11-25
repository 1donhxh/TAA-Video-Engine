import type { SceneConfig } from "../types/scene";

export const TIMING_LIMITS = {
    minimumSceneDuration: 1,
    maximumSceneDuration: 60,
    maximumVideoDuration: 60,
    defaultNarrationPadding: 0.75,
    defaultMinimumDuration: 3,
    maximumNarrationPadding: 10,
} as const;

export function validateTiming(
    scene: SceneConfig
): void {
    const duration = scene.durationInSeconds;

    if (
        !Number.isFinite(duration) ||
        duration < TIMING_LIMITS.minimumSceneDuration ||
        duration > TIMING_LIMITS.maximumSceneDuration
    ) {
        throw new Error(
            "Scene duration must be between 1 and 60 seconds."
        );
    }

    if (
        scene.timingMode !== undefined &&
        scene.timingMode !== "auto" &&
        scene.timingMode !== "fixed"
    ) {
        throw new Error("Invalid timing mode.");
    }

    if (scene.minimumDuration !== undefined) {
        if (
            !Number.isFinite(scene.minimumDuration) ||
            scene.minimumDuration < 1 ||
            scene.minimumDuration > 60
        ) {
            throw new Error(
                "Minimum duration must be between 1 and 60 seconds."
            );
        }
    }

    if (scene.narrationPadding !== undefined) {
        if (
            !Number.isFinite(scene.narrationPadding) ||
            scene.narrationPadding < 0 ||
            scene.narrationPadding >
                TIMING_LIMITS.maximumNarrationPadding
        ) {
            throw new Error(
                "Narration padding must be between 0 and 10 seconds."
            );
        }
    }
}

export function getVideoTiming(
    scenes: SceneConfig[]
) {
    const totalDuration = scenes.reduce(
        (total, scene) =>
            total + scene.durationInSeconds,
        0
    );

    const remainingDuration = Math.max(
        0,
        TIMING_LIMITS.maximumVideoDuration -
            totalDuration
    );

    const exceededDuration = Math.max(
        0,
        totalDuration -
            TIMING_LIMITS.maximumVideoDuration
    );

    return {
        totalDuration,
        remainingDuration,
        exceededDuration,

        exceedsLimit:
            totalDuration >
            TIMING_LIMITS.maximumVideoDuration,

        percentage:
            (totalDuration /
                TIMING_LIMITS.maximumVideoDuration) *
            100,
    };
}