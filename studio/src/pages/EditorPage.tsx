import { useState } from "react";

import EditorLayout from "../components/layout/EditorLayout";
import EditorToolbar from "../components/layout/EditorToolbar";
import SceneSidebar from "../components/layout/SceneSidebar";
import type { SidebarScene } from "../components/layout/SceneSidebar";
import PreviewWorkspace from "../components/preview/PreviewWorkspace";
import PropertiesInspector from "../components/inspector/PropertiesInspector";
import TimelinePanel from "../components/timeline/TimelinePanel";

const sampleScenes: SidebarScene[] = [
    {
        id: "scene-1",
        name: "The Hook",
        durationInSeconds: 5,
    },
    {
        id: "scene-2",
        name: "Explanation",
        durationInSeconds: 15,
    },
    {
        id: "scene-3",
        name: "Visual Example",
        durationInSeconds: 20,
    },
    {
        id: "scene-4",
        name: "The Animated Answer",
        durationInSeconds: 10,
    },
];

export default function EditorPage() {
    const [scenes, setScenes] =
        useState<SidebarScene[]>(sampleScenes);

    const [selectedSceneId, setSelectedSceneId] =
        useState<string | null>("scene-1");

    const [isDirty, setIsDirty] = useState(false);

    const selectedScene = scenes.find(
        (scene) => scene.id === selectedSceneId
    );

    const updateScene = (updatedScene: SidebarScene) => {
        setScenes((currentScenes) =>
            currentScenes.map((scene) =>
                scene.id === updatedScene.id
                    ? updatedScene
                    : scene
            )
        );

        setIsDirty(true);
    };

    return (
        <EditorLayout
            toolbar={
                <EditorToolbar
                    projectName="Untitled Project"
                    isDirty={isDirty}
                />
            }

            sidebar={
                <SceneSidebar
                    scenes={scenes}
                    selectedSceneId={selectedSceneId}
                    onSelectScene={setSelectedSceneId}
                />
            }

            preview={
                <PreviewWorkspace
                    sceneName={selectedScene?.name}
                    durationInSeconds={
                        selectedScene?.durationInSeconds ?? 0
                    }
                    width={720}
                    height={1280}
                    fps={30}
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
                    selectedSceneId={selectedSceneId}
                    onSelectScene={setSelectedSceneId}
                />
            }
        />
    );
}