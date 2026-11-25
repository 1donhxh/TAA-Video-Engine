import { useState } from "react";

import EditorLayout from "../components/layout/EditorLayout";
import EditorToolbar from "../components/layout/EditorToolbar";
import SceneSidebar from "../components/layout/SceneSidebar";
import PreviewWorkspace from "../components/preview/PreviewWorkspace";
import PropertiesInspector from "../components/inspector/PropertiesInspector";
import TimelinePanel from "../components/timeline/TimelinePanel";

import type { SidebarScene } from "../components/layout/SceneSidebar";

import { useProjectStore } from "../store/projectStore";

export default function EditorPage() {
    const project = useProjectStore((state) =>
        state.projects.find(
            (item) => item.id === state.activeProjectId
        )
    );

    const closeProject = useProjectStore(
        (state) => state.closeProject
    );

    const updateProjectConfig = useProjectStore(
        (state) => state.updateProjectConfig
    );

    const [selectedSceneId, setSelectedSceneId] =
        useState<string | null>(null);

    const [isDirty, setIsDirty] = useState(false);

    if (!project) {
        return (
            <div className="editor-project-error">
                <h2>Project not found</h2>

                <button onClick={closeProject}>
                    Return to dashboard
                </button>
            </div>
        );
    }

    const config = project.config;

    const scenes: SidebarScene[] =
        config.scenes.map((scene) => ({
            id: scene.id,
            name: scene.name,
            durationInSeconds: scene.durationInSeconds,
        }));

    const selectedScene =
        scenes.find(
            (scene) => scene.id === selectedSceneId
        ) ?? scenes[0];

    const activeSceneId =
        selectedScene?.id ?? null;

    const updateScene = (
        updatedScene: SidebarScene
    ) => {
        const updatedConfig = {
            ...config,

            scenes: config.scenes.map((scene) =>
                scene.id === updatedScene.id
                    ? {
                          ...scene,
                          name: updatedScene.name,
                          durationInSeconds:
                              updatedScene.durationInSeconds,
                      }
                    : scene
            ),
        };

        updateProjectConfig(
            project.id,
            updatedConfig
        );

        setIsDirty(true);
    };

    return (
        <EditorLayout
            toolbar={
                <EditorToolbar
                    projectName={project.name}
                    isDirty={isDirty}
                    onBack={closeProject}
                />
            }

            sidebar={
                <SceneSidebar
                    scenes={scenes}
                    selectedSceneId={activeSceneId}
                    onSelectScene={setSelectedSceneId}
                />
            }

            preview={
                <PreviewWorkspace
                    sceneName={selectedScene?.name}
                    durationInSeconds={
                        selectedScene?.durationInSeconds ?? 0
                    }
                    width={config.settings.width}
                    height={config.settings.height}
                    fps={config.settings.fps}
                />
            }

            inspector={
                <PropertiesInspector
                    scene={selectedScene}
                    onSceneChange={updateScene}
                />
            }

            timeline={
                <TimelinePanel
                    scenes={scenes}
                    selectedSceneId={activeSceneId}
                    onSelectScene={setSelectedSceneId}
                />
            }
        />
    );
}