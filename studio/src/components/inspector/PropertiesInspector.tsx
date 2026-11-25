import {
    Film,
    Clock,
    AlertTriangle,
} from "lucide-react";

import Panel from "../ui/Panel";
import NumberField from "../ui/NumberField";
import BackgroundInspector from "./BackgroundInspector";

import type { SceneConfig } from "../../types/scene";
import type { BackgroundConfig } from "@engine/types/engine";

import {
    getVideoTiming,
    TIMING_LIMITS,
} from "../../utils/timingUtils";

type PropertiesInspectorProps = {
    scene?: SceneConfig;
    scenes: SceneConfig[];
    projectBackground: BackgroundConfig;
    width?: number;
    height?: number;
    onSceneChange: (scene: SceneConfig) => void;
};

export default function PropertiesInspector({
    scene,
    scenes,
    projectBackground,
    width = 720,
    height = 1280,
    onSceneChange,
}: PropertiesInspectorProps) {
    const timing = getVideoTiming(scenes);

    if (!scene) {
        return (
            <Panel title="Properties">
                <div className="panel-placeholder">
                    <Film size={28} />
                    <span>
                        Select a scene to edit its properties.
                    </span>
                </div>
            </Panel>
        );
    }

    const updateScene = (
        changes: Partial<SceneConfig>
    ) => {
        onSceneChange({
            ...scene,
            ...changes,
            id: scene.id,
        });
    };

    const timingMode =
        scene.timingMode ?? "auto";

    return (
        <Panel
            title="Properties"
            className="properties-inspector"
        >
            <div className="inspector-selection">
                <Film size={20} />

                <div>
                    <strong>{scene.name}</strong>
                    <span>Scene properties</span>
                </div>
            </div>

            <section className="inspector-section">
                <h3>General</h3>

                <label>
                    <span>Scene name</span>

                    <input
                        type="text"
                        value={scene.name}
                        maxLength={80}
                        onChange={(event) =>
                            updateScene({
                                name: event.target.value,
                            })
                        }
                        onBlur={() => {
                            updateScene({
                                name:
                                    scene.name.trim() ||
                                    "Untitled Scene",
                            });
                        }}
                    />
                </label>
            </section>

            <section className="inspector-section">
                <h3>Timing</h3>

                <label>
                    <span>Timing mode</span>

                    <select
                        value={timingMode}
                        onChange={(event) =>
                            updateScene({
                                timingMode:
                                    event.target.value ===
                                    "auto"
                                        ? "auto"
                                        : "fixed",
                            })
                        }
                    >
                        <option value="fixed">
                            Fixed
                        </option>

                        <option value="auto">
                            Automatic
                        </option>
                    </select>
                </label>

                <p className="timing-description">
                    {timingMode === "auto"
                        ? "The engine adjusts scene timing based on narration and visual animations."
                        : "Preserves the configured duration as a baseline and extends it when necessary."}
                </p>

                <NumberField
                    key={`${scene.id}-duration`}
                    label="Duration (seconds)"
                    value={scene.durationInSeconds}
                    min={1}
                    max={60}
                    step={0.5}
                    onChange={(value) =>
                        updateScene({
                            durationInSeconds: value,
                        })
                    }
                />

                <NumberField
                    key={`${scene.id}-minimum`}
                    label="Minimum duration"
                    value={
                        scene.minimumDuration ??
                        TIMING_LIMITS.defaultMinimumDuration
                    }
                    min={1}
                    max={60}
                    step={0.5}
                    onChange={(value) =>
                        updateScene({
                            minimumDuration: value,
                        })
                    }
                />

                <NumberField
                    key={`${scene.id}-padding`}
                    label="Narration padding"
                    value={
                        scene.narrationPadding ??
                        TIMING_LIMITS.defaultNarrationPadding
                    }
                    min={0}
                    max={10}
                    step={0.25}
                    onChange={(value) =>
                        updateScene({
                            narrationPadding: value,
                        })
                    }
                />

                <p className="timing-description">
                    Padding adds extra time after
                    narration finishes.
                </p>
            </section>

            <section className="inspector-section">
                <h3>Video Duration</h3>

                <div className="timing-budget">
                    <div className="timing-budget-header">
                        <Clock size={16} />

                        <strong>
                            {timing.totalDuration.toFixed(1)}s
                            {" / "}
                            {TIMING_LIMITS.maximumVideoDuration}s
                        </strong>
                    </div>

                    <div
                        className="timing-budget-track"
                        role="progressbar"
                        aria-label="Video duration budget"
                        aria-valuemin={0}
                        aria-valuemax={60}
                        aria-valuenow={Math.min(
                            60,
                            timing.totalDuration
                        )}
                    >
                        <div
                            className={`timing-budget-fill ${
                                timing.exceedsLimit
                                    ? "timing-budget-fill--danger"
                                    : ""
                            }`}
                            style={{
                                width: `${Math.min(
                                    100,
                                    timing.percentage
                                )}%`,
                            }}
                        />
                    </div>

                    {timing.exceedsLimit ? (
                        <div
                            className="timing-warning"
                            role="status"
                        >
                            <AlertTriangle size={16} />

                            <span>
                                Video exceeds the
                                60-second target by{" "}
                                {timing.exceededDuration
                                    .toFixed(1)}s.
                            </span>
                        </div>
                    ) : (
                        <span className="timing-remaining">
                            {timing.remainingDuration
                                .toFixed(1)}s remaining
                        </span>
                    )}

                    <p className="timing-description">
                        Final duration may change
                        after narration optimization.
                    </p>
                </div>
            </section>

            <BackgroundInspector
                key={scene.id}
                projectBackground={projectBackground}
                sceneBackground={scene.background}
                onChange={(background) =>
                    updateScene({ background })
                }
            />

            <section className="inspector-section">
                <h3>Transform</h3>

                <div className="inspector-placeholder">
                    Select a visual element to edit
                    its position.
                </div>
            </section>

            <section className="inspector-section">
                <h3>Dimensions</h3>

                <div className="inspector-grid">
                    <label>
                        <span>Width</span>

                        <input
                            type="number"
                            value={width}
                            disabled
                        />
                    </label>

                    <label>
                        <span>Height</span>

                        <input
                            type="number"
                            value={height}
                            disabled
                        />
                    </label>
                </div>
            </section>

            <section className="inspector-section">
                <h3>Animation</h3>

                <div className="inspector-placeholder">
                    Element animation controls
                    will be available in a later phase.
                </div>
            </section>
        </Panel>
    );
}