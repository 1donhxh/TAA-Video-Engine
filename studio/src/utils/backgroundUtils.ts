import type { BackgroundConfig } from "@engine/types/engine";

export const DEFAULT_BACKGROUND: BackgroundConfig = {
    type: "grid",
    color: "#EDEEF1",
    gridColor: "#B8BEC8",
    gridSize: 40,
    opacity: 0.35,
};

export function resolveBackground(
    projectBackground: BackgroundConfig,
    sceneBackground?: BackgroundConfig
): BackgroundConfig {
    return {
        ...DEFAULT_BACKGROUND,
        ...(sceneBackground ?? projectBackground),
    };
}

export function validateBackground(
    background: BackgroundConfig
): void {
    const isHexColor = (value: string) =>
        /^#[0-9A-Fa-f]{6}$/.test(value);

    if (
        background.type !== "grid" &&
        background.type !== "solid"
    ) {
        throw new Error("Invalid background type.");
    }

    if (!isHexColor(background.color)) {
        throw new Error("Invalid background color.");
    }

    if (
        background.gridColor !== undefined &&
        !isHexColor(background.gridColor)
    ) {
        throw new Error("Invalid grid color.");
    }

    if (background.gridSize !== undefined) {
        if (
            !Number.isFinite(background.gridSize) ||
            background.gridSize < 1
        ) {
            throw new Error(
                "Grid size must be at least 1 pixel."
            );
        }
    }

    if (background.opacity !== undefined) {
        if (
            !Number.isFinite(background.opacity) ||
            background.opacity < 0 ||
            background.opacity > 1
        ) {
            throw new Error(
                "Grid opacity must be between 0 and 1."
            );
        }
    }
}

export function createBackgroundOverride(
    projectBackground: BackgroundConfig
): BackgroundConfig {
    return resolveBackground(projectBackground);
}