import type { SyntheticEvent } from "react";
import type { PlayerRef } from "@remotion/player";

import type { PlaybackRate } from "../types/player";

import { usePlaybackStore } from "./playbackStore";

import {
    clampFrame,
    clampVolume,
} from "../utils/playerUtils";

let activePlayer: PlayerRef | null = null;

export const playerController = {
    attach(player: PlayerRef) {
        activePlayer = player;
    },

    detach(player: PlayerRef) {
        if (activePlayer === player) {
            activePlayer = null;
        }
    },

    isReady(): boolean {
        return activePlayer !== null;
    },

    play(event?: SyntheticEvent) {
        const player = activePlayer;

        if (!player) return;

        const state = usePlaybackStore.getState();

        if (state.status === "error") return;

        if (
            state.status === "ended" ||
            player.getCurrentFrame() >=
                state.durationInFrames - 1
        ) {
            player.seekTo(0);
        }

        player.play(event);
    },

    pause() {
        activePlayer?.pause();
    },

    togglePlayback(event?: SyntheticEvent) {
        const player = activePlayer;

        if (!player) return;

        if (player.isPlaying()) {
            player.pause();
        } else {
            playerController.play(event);
        }
    },

    restart(event?: SyntheticEvent) {
        const player = activePlayer;

        if (!player) return;

        player.seekTo(0);

        usePlaybackStore
            .getState()
            .setCurrentFrame(0);

        playerController.play(event);
    },

    seekToFrame(frame: number) {
        const player = activePlayer;

        if (!player) return;

        const state = usePlaybackStore.getState();

        const safeFrame = clampFrame(
            frame,
            state.durationInFrames
        );

        player.seekTo(safeFrame);

        state.setCurrentFrame(safeFrame);

        if (
            !player.isPlaying() &&
            state.status !== "error"
        ) {
            state.setStatus("paused");
        }
    },

    goToStart() {
        playerController.pause();
        playerController.seekToFrame(0);
    },

    goToEnd() {
        playerController.pause();

        playerController.seekToFrame(
            usePlaybackStore.getState()
                .durationInFrames - 1
        );
    },

    nextFrame() {
        const player = activePlayer;

        if (!player) return;

        player.pause();

        playerController.seekToFrame(
            player.getCurrentFrame() + 1
        );
    },

    previousFrame() {
        const player = activePlayer;

        if (!player) return;

        player.pause();

        playerController.seekToFrame(
            player.getCurrentFrame() - 1
        );
    },

    setVolume(volume: number) {
        const safeVolume = clampVolume(volume);

        activePlayer?.setVolume(safeVolume);

        usePlaybackStore
            .getState()
            .setVolume(safeVolume);
    },

    toggleMuted() {
        const player = activePlayer;

        if (!player) return;

        const state = usePlaybackStore.getState();

        if (state.muted) {
            player.unmute();
            state.setMuted(false);
        } else {
            player.mute();
            state.setMuted(true);
        }
    },

    toggleLoop() {
        usePlaybackStore.getState().toggleLoop();
    },

    setPlaybackRate(rate: PlaybackRate) {
        usePlaybackStore
            .getState()
            .setPlaybackRate(rate);
    },
};