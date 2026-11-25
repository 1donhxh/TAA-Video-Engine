import {
    Plus,
    Film,
    MoreHorizontal,
    GripVertical,
    Layers,
} from "lucide-react";

import Panel from "../ui/Panel";
import Button from "../ui/Button";
import IconButton from "../ui/IconButton";

export type SidebarScene = {
    id: string;
    name: string;
    durationInSeconds: number;
};

type SceneSidebarProps = {
    scenes: SidebarScene[];
    selectedSceneId: string | null;
    onSelectScene: (id: string) => void;
};

export default function SceneSidebar({
    scenes,
    selectedSceneId,
    onSelectScene,
}: SceneSidebarProps) {
    const totalDuration = scenes.reduce(
        (total, scene) => total + scene.durationInSeconds,
        0
    );

    return (
        <Panel
            title="Scenes"
            className="scene-sidebar"
            actions={
                <IconButton
                    icon={<Plus size={18} />}
                    label="Add scene"
                    disabled
                />
            }
        >
            <div className="scene-sidebar-content">
                <div className="scene-summary">
                    <Layers size={14} />

                    <span>
                        {scenes.length} scenes
                    </span>

                    <span className="scene-total-duration">
                        {totalDuration.toFixed(1)}s
                    </span>
                </div>

                <div className="scene-list">
                    {scenes.map((scene, index) => {
                        const selected =
                            scene.id === selectedSceneId;

                        return (
                            <div
                                key={scene.id}
                                className={`scene-card ${
                                    selected
                                        ? "scene-card--selected"
                                        : ""
                                }`}
                            >
                                <div className="scene-card-header">
                                    <GripVertical
                                        size={14}
                                        className="scene-grip"
                                    />

                                    <span className="scene-number">
                                        Scene {index + 1}
                                    </span>

                                    <IconButton
                                        icon={
                                            <MoreHorizontal size={16} />
                                        }
                                        label="Scene options"
                                        disabled
                                    />
                                </div>

                                <button
                                    type="button"
                                    className="scene-select-button"
                                    onClick={() =>
                                        onSelectScene(scene.id)
                                    }
                                    aria-pressed={selected}
                                >
                                    <div className="scene-thumbnail">
                                        <Film size={24} />

                                        <span>
                                            {String(index + 1).padStart(
                                                2,
                                                "0"
                                            )}
                                        </span>
                                    </div>

                                    <div className="scene-details">
                                        <span className="scene-name">
                                            {scene.name}
                                        </span>

                                        <span className="scene-duration">
                                            {scene.durationInSeconds.toFixed(1)}s
                                        </span>
                                    </div>
                                </button>
                            </div>
                        );
                    })}
                </div>

                {scenes.length === 0 && (
                    <div className="scene-empty">
                        No scenes available.
                    </div>
                )}

                <Button
                    variant="ghost"
                    size="sm"
                    className="add-scene-button"
                    disabled
                >
                    <Plus size={16} />
                    Add Scene
                </Button>
            </div>
        </Panel>
    );
}