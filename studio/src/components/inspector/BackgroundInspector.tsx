import { RotateCcw } from "lucide-react";

import Button from "../ui/Button";
import NumberField from "../ui/NumberField";

import type { BackgroundConfig } from "@engine/types/engine";

import {
    resolveBackground,
    createBackgroundOverride,
    validateBackground,
} from "../../utils/backgroundUtils";

type BackgroundInspectorProps = {
    projectBackground: BackgroundConfig;
    sceneBackground?: BackgroundConfig;
    onChange: (
        background: BackgroundConfig | undefined
    ) => void;
};

export default function BackgroundInspector({
    projectBackground,
    sceneBackground,
    onChange,
}: BackgroundInspectorProps) {
    const inherited =
        sceneBackground === undefined;

    const background = resolveBackground(
        projectBackground,
        sceneBackground
    );

    const updateBackground = (
        changes: Partial<BackgroundConfig>
    ) => {
        const updated = {
            ...background,
            ...changes,
        };

        validateBackground(updated);

        onChange(updated);
    };

    return (
        <section className="inspector-section">
            <h3>Appearance</h3>

            <label>
                <span>Background source</span>

                <select
                    value={
                        inherited
                            ? "project"
                            : "custom"
                    }
                    onChange={(event) => {
                        if (
                            event.target.value ===
                            "project"
                        ) {
                            onChange(undefined);
                        } else {
                            onChange(
                                createBackgroundOverride(
                                    projectBackground
                                )
                            );
                        }
                    }}
                >
                    <option value="project">
                        Use project background
                    </option>

                    <option value="custom">
                        Custom scene background
                    </option>
                </select>
            </label>

            <div
                className="background-swatch"
                style={{
                    backgroundColor:
                        background.color,
                }}
            >
                {background.type === "grid" && (
                    <div
                        className="background-swatch-grid"
                        style={{
                            backgroundImage: `
                                linear-gradient(
                                    to right,
                                    ${background.gridColor} 1px,
                                    transparent 1px
                                ),
                                linear-gradient(
                                    to bottom,
                                    ${background.gridColor} 1px,
                                    transparent 1px
                                )
                            `,
                            backgroundSize:
                                `${(background.gridSize ?? 40) / 2}px ` +
                                `${(background.gridSize ?? 40) / 2}px`,
                            opacity:
                                background.opacity ?? 0.35,
                        }}
                    />
                )}
            </div>

            <label>
                <span>Background type</span>

                <select
                    value={background.type}
                    disabled={inherited}
                    onChange={(event) =>
                        updateBackground({
                            type:
                                event.target.value ===
                                "solid"
                                    ? "solid"
                                    : "grid",
                        })
                    }
                >
                    <option value="grid">
                        Grid
                    </option>

                    <option value="solid">
                        Solid
                    </option>
                </select>
            </label>

            <label>
                <span>Background color</span>

                <div className="background-color-field">
                    <input
                        type="color"
                        value={background.color}
                        disabled={inherited}
                        onChange={(event) =>
                            updateBackground({
                                color: event.target.value,
                            })
                        }
                    />

                    <span>
                        {background.color.toUpperCase()}
                    </span>
                </div>
            </label>

            {background.type === "grid" && (
                <>
                    <label>
                        <span>Grid color</span>

                        <div className="background-color-field">
                            <input
                                type="color"
                                value={
                                    background.gridColor ??
                                    "#B8BEC8"
                                }
                                disabled={inherited}
                                onChange={(event) =>
                                    updateBackground({
                                        gridColor:
                                            event.target.value,
                                    })
                                }
                            />

                            <span>
                                {(
                                    background.gridColor ??
                                    "#B8BEC8"
                                ).toUpperCase()}
                            </span>
                        </div>
                    </label>

                    <NumberField
                        label="Grid spacing (px)"
                        value={
                            background.gridSize ?? 40
                        }
                        min={1}
                        max={200}
                        step={1}
                        disabled={inherited}
                        onChange={(value) =>
                            updateBackground({
                                gridSize: value,
                            })
                        }
                    />

                    <label>
                        <span>
                            Grid opacity:{" "}
                            {Math.round(
                                (background.opacity ?? 0.35)
                                    * 100
                            )}%
                        </span>

                        <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.01}
                            value={
                                background.opacity ?? 0.35
                            }
                            disabled={inherited}
                            onChange={(event) =>
                                updateBackground({
                                    opacity: Number(
                                        event.target.value
                                    ),
                                })
                            }
                        />
                    </label>
                </>
            )}

            <Button
                variant="secondary"
                size="sm"
                disabled={inherited}
                onClick={() => onChange(undefined)}
            >
                <RotateCcw size={14} />
                Reset to project background
            </Button>

            <p className="timing-description">
                {inherited
                    ? "This scene inherits the project's background."
                    : "Background changes apply only to this scene."}
            </p>
        </section>
    );
}