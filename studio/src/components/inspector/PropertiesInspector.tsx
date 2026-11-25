import {
    SlidersHorizontal,
    Film,
    Clock,
    Palette,
    Move,
    Maximize2,
    Sparkles,
} from "lucide-react";

import Panel from "../ui/Panel";
import type { SidebarScene } from "../layout/SceneSidebar";

type PropertiesInspectorProps = {
    scene?: SidebarScene;
    onSceneChange: (scene: SidebarScene) => void;
};

export default function PropertiesInspector({
    scene,
    onSceneChange,
}: PropertiesInspectorProps) {
    if (!scene) {
        return (
            <Panel title="Properties">
                <div className="panel-placeholder">
                    <SlidersHorizontal size={28} />
                    <p>No Selection</p>
                    <span>Select a scene to edit its properties.</span>
                </div>
            </Panel>
        );
    }

    return (
        <Panel
            title="Properties"
            className="properties-inspector"
        >
            <div className="inspector-selection">
                <div className="inspector-selection-icon">
                    <Film size={20} />
                </div>

                <div>
                    <strong>Scene Properties</strong>
                    <span>{scene.id}</span>
                </div>
            </div>

            <section className="inspector-section">
                <h3>
                    <Film size={15} />
                    General
                </h3>

                <label className="inspector-field">
                    <span>Scene Name</span>

                    <input
                        type="text"
                        value={scene.name}
                        maxLength={80}
                        onChange={(event) =>
                            onSceneChange({
                                ...scene,
                                name: event.target.value,
                            })
                        }
                    />
                </label>
            </section>

            <section className="inspector-section">
                <h3>
                    <Clock size={15} />
                    Timing
                </h3>

                <label className="inspector-field">
                    <span>Duration (seconds)</span>

                    <input
                        type="number"
                        min={1}
                        max={60}
                        step={0.5}
                        value={scene.durationInSeconds}
                        onChange={(event) => {
                            const value =
                                event.target.valueAsNumber;

                            if (
                                Number.isFinite(value) &&
                                value >= 1 &&
                                value <= 60
                            ) {
                                onSceneChange({
                                    ...scene,
                                    durationInSeconds: value,
                                });
                            }
                        }}
                    />
                </label>

                <label className="inspector-field">
                    <span>Timing Mode</span>

                    <select disabled defaultValue="auto">
                        <option value="auto">Automatic</option>
                        <option value="fixed">Fixed</option>
                    </select>
                </label>
            </section>

            <section className="inspector-section">
                <h3>
                    <Palette size={15} />
                    Appearance
                </h3>

                <label className="inspector-field">
                    <span>Background Type</span>

                    <select disabled defaultValue="grid">
                        <option value="grid">Grid</option>
                        <option value="solid">Solid</option>
                    </select>
                </label>

                <label className="inspector-field">
                    <span>Background Color</span>

                    <div className="inspector-color-field">
                        <input
                            type="color"
                            value="#edeef1"
                            disabled
                        />

                        <span>#EDEEF1</span>
                    </div>
                </label>
            </section>

            <section className="inspector-section">
                <h3>
                    <Move size={15} />
                    Transform
                </h3>

                <div className="inspector-empty">
                    Select an element to edit its position.
                </div>
            </section>

            <section className="inspector-section">
                <h3>
                    <Maximize2 size={15} />
                    Dimensions
                </h3>

                <div className="inspector-field-grid">
                    <label className="inspector-field">
                        <span>Width</span>
                        <input value="720" disabled />
                    </label>

                    <label className="inspector-field">
                        <span>Height</span>
                        <input value="1280" disabled />
                    </label>
                </div>
            </section>

            <section className="inspector-section">
                <h3>
                    <Sparkles size={15} />
                    Animation
                </h3>

                <div className="inspector-empty">
                    Select an element to configure animations.
                </div>
            </section>
        </Panel>
    );
}