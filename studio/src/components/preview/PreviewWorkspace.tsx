import { useEffect, useRef, useState } from "react";

import {
    Clapperboard,
    Play,
    SkipBack,
    SkipForward,
    Volume2,
    Maximize,
    Minimize,
    Monitor,
} from "lucide-react";

import IconButton from "../ui/IconButton";

import type { BackgroundConfig } from "@engine/types/engine";

import {
    DEFAULT_BACKGROUND,
    resolveBackground,
} from "../../utils/backgroundUtils";

type PreviewWorkspaceProps = {
    sceneName?: string;
    durationInSeconds?: number;
    width?: number;
    height?: number;
    fps?: number;
    background?: BackgroundConfig;
};

export default function PreviewWorkspace({
    sceneName = "Video Preview",
    durationInSeconds = 0,
    width = 720,
    height = 1280,
    fps = 30,
    background = DEFAULT_BACKGROUND,
}: PreviewWorkspaceProps) {
    const workspaceRef =
        useRef<HTMLDivElement>(null);

    const [isFullscreen, setIsFullscreen] =
        useState(false);

    const [error, setError] = useState("");

    const resolved = resolveBackground(background);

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
            setError("");

            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await workspaceRef.current
                    ?.requestFullscreen();
            }
        } catch {
            setError("Fullscreen is unavailable.");
        }
    };

    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);

        return `${String(minutes).padStart(2, "0")}:${String(
            remaining
        ).padStart(2, "0")}`;
    };

    const isDarkBackground = (color: string) => {
        const hex = color.replace("#", "");

        const red = parseInt(hex.slice(0, 2), 16);
        const green = parseInt(hex.slice(2, 4), 16);
        const blue = parseInt(hex.slice(4, 6), 16);

        const brightness =
            (red * 299 + green * 587 + blue * 114)
            / 1000;

        return brightness < 145;
    };

    const foreground = isDarkBackground(
        resolved.color
    )
        ? "#FAF7EE"
        : "#222222";

    const gridPercentage =
        ((resolved.gridSize ?? 40) / width) * 100;

    const gridHeightPercentage =
        ((resolved.gridSize ?? 40) / height) * 100;

    return (
        <div
            className="preview-workspace"
            ref={workspaceRef}
        >
            <div className="preview-toolbar">
                <div className="preview-title">
                    <Monitor size={16} />
                    <strong>Preview</strong>
                </div>

                <span>{sceneName}</span>

                <span className="preview-resolution">
                    {width} × {height}
                </span>
            </div>

            <div className="preview-stage">
                <div
                    className="workspace-canvas"
                    style={{
                        aspectRatio: `${width} / ${height}`,
                        width: `min(100cqw, ${
                            (width / height) * 100
                        }cqh)`,
                        backgroundColor: resolved.color,
                        backgroundImage: "none",
                        color: foreground,
                        position: "relative",
                        overflow: "hidden",
                    }}
                >
                    {resolved.type === "grid" && (
                        <div
                            className="preview-background-grid"
                            style={{
                                backgroundImage: `
                                    linear-gradient(
                                        to right,
                                        ${resolved.gridColor} 1px,
                                        transparent 1px
                                    ),
                                    linear-gradient(
                                        to bottom,
                                        ${resolved.gridColor} 1px,
                                        transparent 1px
                                    )
                                `,
                                backgroundSize:
                                    `${gridPercentage}% ` +
                                    `${gridHeightPercentage}%`,
                                opacity:
                                    resolved.opacity ?? 0.35,
                            }}
                        />
                    )}

                    <div className="preview-canvas-content">
                        <Clapperboard size={36} />

                        <strong>{sceneName}</strong>

                        <span>
                            {width} × {height}
                        </span>
                    </div>
                </div>
            </div>

            <div className="preview-controls">
                <span className="preview-timecode">
                    00:00 / {formatTime(durationInSeconds)}
                </span>

                <div className="preview-playback">
                    <IconButton
                        icon={<SkipBack size={18} />}
                        label="Previous frame"
                        disabled
                    />

                    <button
                        type="button"
                        className="preview-play-button"
                        aria-label="Play preview"
                        disabled
                    >
                        <Play size={20} />
                    </button>

                    <IconButton
                        icon={<SkipForward size={18} />}
                        label="Next frame"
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
                        disabled={!document.fullscreenEnabled}
                        onClick={toggleFullscreen}
                    />
                </div>
            </div>

            <div className="preview-footer">
                <span>
                    {width} × {height} · {fps} FPS
                </span>

                <span>
                    {error || "Preview Mode"}
                </span>
            </div>
        </div>
    );
}