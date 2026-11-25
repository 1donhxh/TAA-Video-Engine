
import {
    memo,
    useEffect,
    useMemo,
    useRef,
} from "react";

import {
    Player,
    type PlayerRef,
} from "@remotion/player";

import { DynamicVideo } from "@engine/engine/DynamicVideo";

import type { DynamicVideoConfig } from "@engine/types/scene";
import type { AudioManifest } from "@engine/types/audio";

import {
    createPlayerConfiguration,
    clampFrame,
} from "../../utils/playerUtils";

import { PLAYER_CONFIG } from "../../config/player";

import { usePlaybackStore } from "../../store/playbackStore";

import { playerController } from "../../store/playerController";

import {
    selectLoop,
    selectPlaybackRate,
} from "../../store/playbackSelectors";

type LivePreviewProps = {
    projectId: string;
    config: DynamicVideoConfig;
    audioManifest?: AudioManifest;
};

const LivePreview = memo(function LivePreview({
    projectId,
    config,
    audioManifest,
}: LivePreviewProps) {
    const playerRef = useRef<PlayerRef>(null);

    const loop = usePlaybackStore(
        selectLoop
    );

    const playbackRate = usePlaybackStore(
        selectPlaybackRate
    );

    const configuration = useMemo(
        () => createPlayerConfiguration(config),
        [config]
    );

    const inputProps = useMemo(
        () => ({
            config,
            audioManifest,
        }),
        [config, audioManifest]
    );

    // Initialize the player for the current project.
    useEffect(() => {
        const store = usePlaybackStore.getState();

        const player = playerRef.current;

        if (!player) return;

        playerController.attach(player);

        store.initializePlayer(
            projectId,
            configuration
        );

        player.setVolume(configuration.volume);

        if (configuration.muted) {
            player.mute();
        } else {
            player.unmute();
        }

        return () => {
            playerController.detach(player);

            const currentStore =
                usePlaybackStore.getState();

            if (
                currentStore.projectId === projectId
            ) {
                currentStore.resetPlayer();
            }
        };
    }, [projectId]);

    // Synchronize duration and frame rate.
    useEffect(() => {
        const store = usePlaybackStore.getState();

        store.setDuration(
            configuration.durationInFrames
        );

        store.setFps(configuration.fps);

        const player = playerRef.current;

        if (player) {
            const currentFrame =
                player.getCurrentFrame();

            const safeFrame = clampFrame(
                currentFrame,
                configuration.durationInFrames
            );

            if (safeFrame !== currentFrame) {
                player.seekTo(safeFrame);
            }
        }
    }, [
        configuration.durationInFrames,
        configuration.fps,
    ]);

    // Synchronize actual Remotion playback events.
    useEffect(() => {
        const player = playerRef.current;

        if (!player) return;

        const handlePlay = () => {
            usePlaybackStore
                .getState()
                .setStatus("playing");
        };

        const handlePause = () => {
            const store =
                usePlaybackStore.getState();

            if (
                store.status !== "ended" &&
                store.status !== "error"
            ) {
                store.setStatus("paused");
            }
        };

        const handleEnded = () => {
            const store =
                usePlaybackStore.getState();

            store.setCurrentFrame(
                store.durationInFrames - 1
            );

            store.setStatus("ended");
        };

        const handleFrameUpdate = (
            event: {
                detail: {
                    frame: number;
                };
            }
        ) => {
            usePlaybackStore
                .getState()
                .setCurrentFrame(
                    event.detail.frame
                );
        };

        player.addEventListener(
            "play",
            handlePlay
        );

        player.addEventListener(
            "pause",
            handlePause
        );

        player.addEventListener(
            "ended",
            handleEnded
        );

        player.addEventListener(
            "frameupdate",
            handleFrameUpdate
        );

        player.addEventListener(
            "seeked",
            handleFrameUpdate
        );

        // Remove listeners when the player is unmounted.
        return () => {
            player.removeEventListener(
                "play",
                handlePlay
            );

            player.removeEventListener(
                "pause",
                handlePause
            );

            player.removeEventListener(
                "ended",
                handleEnded
            );

            player.removeEventListener(
                "frameupdate",
                handleFrameUpdate
            );

            player.removeEventListener(
                "seeked",
                handleFrameUpdate
            );
        };
    }, [projectId]);

    return (
        <div className="live-preview">
            <Player
                ref={playerRef}
                component={DynamicVideo}
                inputProps={inputProps}
                durationInFrames={
                    configuration.durationInFrames
                }
                compositionWidth={
                    configuration.dimensions.width
                }
                compositionHeight={
                    configuration.dimensions.height
                }
                fps={configuration.fps}
                autoPlay={false}
                loop={loop}
                playbackRate={playbackRate}
                controls={false}
                clickToPlay={false}
                allowFullscreen={
                    PLAYER_CONFIG.allowFullscreen
                }
                numberOfSharedAudioTags={
                    PLAYER_CONFIG.numberOfSharedAudioTags
                }
                style={{
                    width: "100%",
                    height: "100%",
                }}
            />
        </div>
    );
});

export default LivePreview;
