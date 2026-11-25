import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Monitor,
    Maximize,
    Minimize,
    Clapperboard,
} from "lucide-react";

import IconButton from "../ui/IconButton";
import LivePreview from "./LivePreview";
import PlaybackControls from "./PlaybackControls";
import "../../styles/playback.css";

import type {
    DynamicVideoConfig,
} from "@engine/types/scene";

import type {
    AudioManifest,
} from "@engine/types/audio";



type PreviewWorkspaceProps = {
    projectId: string;
    config: DynamicVideoConfig;
    sceneName?: string;
    audioManifest?: AudioManifest;
};

export default function PreviewWorkspace({
    projectId,
    config,
    sceneName = "Video Preview",
    audioManifest,
}: PreviewWorkspaceProps) {
    const workspaceRef =
        useRef<HTMLDivElement>(null);

    const [isFullscreen, setIsFullscreen] =
        useState(false);

    const [fullscreenError, setFullscreenError] =
        useState("");



    const {
        width,
        height,
        fps,
    } = config.settings;

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(
                document.fullscreenElement ===
                    workspaceRef.current
            );
        };

        document.addEventListener(
            "fullscreenchange",
            handleFullscreenChange
        );

        return () => {
            document.removeEventListener(
                "fullscreenchange",
                handleFullscreenChange
            );
        };
    }, []);

    const toggleFullscreen = async () => {
        try {
            setFullscreenError("");

            if (
                document.fullscreenElement ===
                workspaceRef.current
            ) {
                await document.exitFullscreen();
            } else {
                await workspaceRef.current
                    ?.requestFullscreen();
            }
        } catch {
            setFullscreenError(
                "Unable to enter fullscreen."
            );
        }
    };

    const hasScenes =
        config.scenes.length > 0;

    return (
        <div
            className="preview-workspace"
            ref={workspaceRef}
        >
            {/* Preview toolbar */}
            <div className="preview-toolbar">
                <div className="preview-toolbar-title">
                    <Monitor size={16} />

                    <strong>Preview</strong>

                    <span className="preview-scene-name" title={sceneName}>{sceneName}</span>
                </div>

                <span className="preview-resolution">
                    {width} × {height}
                </span>
            </div>

            {/* Live rendering workspace */}
            <div className="preview-stage">
                <div
                    className="workspace-canvas workspace-canvas--live"
                    style={{
                        aspectRatio:
                            `${width} / ${height}`,

                        width:
                            `min(100cqw, ${
                                (width / height) * 100
                            }cqh)`,
                    }}
                >
                    {hasScenes ? (
                        <LivePreview
                            key={projectId}
                            projectId={projectId}
                            config={config}
                            audioManifest={audioManifest}
                        />
                    ) : (
                        <div className="preview-empty">
                            <Clapperboard size={36} />

                            <strong>No scenes available</strong>

                            <span>
                                Add a scene to begin.
                            </span>
                        </div>
                    )}
                </div>
            </div>
            {/* Custom playback controls */}
            <PlaybackControls />

            {/* Playback information */}
            <div className="preview-controls">

                <div className="preview-live-status">
                    <span className="preview-live-dot" />

                    Live Preview
                </div>

                <div className="preview-options">
                    <IconButton
                        icon={
                            isFullscreen
                                ? <Minimize size={18} />
                                : <Maximize size={18} />
                        }
                        label={
                            isFullscreen
                                ? "Exit fullscreen"
                                : "Enter fullscreen"
                        }
                        onClick={toggleFullscreen}
                        disabled={
                            !document.fullscreenEnabled
                        }
                    />
                </div>
            </div>

            {/* Preview footer */}
            <div className="preview-information">
                <span>
                    {width} × {height}
                </span>

                <span>{fps} FPS</span>

                <span>
                    Remotion Player
                </span>

                {fullscreenError && (
                    <span role="alert">
                        {fullscreenError}
                    </span>
                )}
            </div>
        </div>
    );
}