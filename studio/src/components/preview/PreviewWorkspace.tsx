import { useRef, useState, useEffect } from "react";

import {
    Monitor,
    Clapperboard,
    Play,
    SkipBack,
    SkipForward,
    Maximize,
    Minimize,
    Volume2,
} from "lucide-react";

import IconButton from "../ui/IconButton";

type PreviewWorkspaceProps = {
    sceneName?: string;
    durationInSeconds?: number;
    width?: number;
    height?: number;
    fps?: number;
};

const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remaining = Math.floor(seconds % 60);

    return `${String(minutes).padStart(2, "0")}:${String(
        remaining
    ).padStart(2, "0")}`;
};

export default function PreviewWorkspace({
    sceneName = "Video Preview",
    durationInSeconds = 0,
    width = 720,
    height = 1280,
    fps = 30,
}: PreviewWorkspaceProps) {
    const workspaceRef = useRef<HTMLDivElement>(null);

    const [isFullscreen, setIsFullscreen] = useState(false);
    const [fullscreenError, setFullscreenError] = useState("");

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(
                document.fullscreenElement === workspaceRef.current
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
        setFullscreenError("");

        try {
            if (document.fullscreenElement === workspaceRef.current) {
                await document.exitFullscreen();
            } else {
                await workspaceRef.current?.requestFullscreen();
            }
        } catch {
            setFullscreenError(
                "Fullscreen is unavailable in this browser."
            );
        }
    };

    return (
        <div
            ref={workspaceRef}
            className="preview-workspace"
        >
            <header className="preview-toolbar">
                <div className="preview-toolbar-title">
                    <Monitor size={16} />
                    <span>Preview</span>
                </div>

                <span className="preview-scene-name">
                    {sceneName}
                </span>

                <span className="preview-resolution">
                    {width} × {height}
                </span>
            </header>

            <div className="preview-stage">
                <div
                    className="workspace-canvas"
                    style={{
                        aspectRatio: `${width} / ${height}`,
                        width: `min(100cqw, ${
                            (width / height) * 100
                        }cqh)`,
                    }}
                >
                    <Clapperboard size={42} />

                    <strong>{sceneName}</strong>

                    <span>
                        {width} × {height}
                    </span>
                </div>
            </div>

            <div className="preview-controls">
                <div className="preview-timecode">
                    <strong>00:00</strong>

                    <span>
                        / {formatTime(durationInSeconds)}
                    </span>
                </div>

                <div className="preview-playback">
                    <IconButton
                        icon={<SkipBack size={18} />}
                        label="Previous scene"
                        disabled
                    />

                    <IconButton
                        icon={<Play size={22} />}
                        label="Play video"
                        className="preview-play-button"
                        disabled
                    />

                    <IconButton
                        icon={<SkipForward size={18} />}
                        label="Next scene"
                        disabled
                    />
                </div>

                <div className="preview-options">
                    <IconButton
                        icon={<Volume2 size={18} />}
                        label="Volume"
                        disabled
                    />

                    <IconButton
                        icon={
                            isFullscreen
                                ? <Minimize size={18} />
                                : <Maximize size={18} />
                        }
                        label={
                            isFullscreen
                                ? "Exit fullscreen"
                                : "Fullscreen"
                        }
                        onClick={toggleFullscreen}
                        disabled={!document.fullscreenEnabled}
                    />
                </div>
            </div>

            <footer className="preview-information">
                <span>
                    {width} × {height} · {fps} FPS
                </span>

                <span>
                    {fullscreenError || "Preview Mode"}
                </span>
            </footer>
        </div>
    );
}