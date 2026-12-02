
import { memo, useMemo } from "react";
import { AbsoluteFill, Sequence } from "remotion";

import { BRAND } from "../config/brand";
import { CAPTIONS } from "../config/captions";
import { AUDIO } from "../config/audio";

import { SceneRenderer } from "./SceneRenderer";
import { calculateTimeline } from "./calculateTimeline";
import { createMediaAssetIndex } from "./resolveMediaAsset";

import { Narration } from "../audio/Narration";
import { Captions } from "../audio/Captions";
import { fitRecordedCaptions } from "../audio/fitRecordedCaptions";
import { recordedNarrationFrames } from "../audio/recordedNarrationFrames";
import { SceneCaptions } from "../audio/SceneCaptions";
import { BackgroundMusic } from "../audio/BackgroundMusic";
import { SoundEffects } from "../audio/SoundEffects";

import type { NarrationRange } from "../audio/BackgroundMusic";
import type { DynamicVideoConfig } from "../types/scene";
import type { AudioManifest } from "../types/audio";

type DynamicVideoProps = {
  config: DynamicVideoConfig;
  audioManifest?: AudioManifest;
};

export const DynamicVideo = memo(function DynamicVideo({
  config,
  audioManifest,
}: DynamicVideoProps) {
  const fps = config.settings.fps;

  const mediaAssets = useMemo(
    () => createMediaAssetIndex(config.assets),
    [config.assets]
  );

  const timeline = useMemo(
    () => calculateTimeline(config),
    [config]
  );

  const narrationSettings = useMemo(
    () => ({
      ...AUDIO.narration,
      ...config.settings.audio?.narration,
    }),
    [config.settings.audio?.narration]
  );

  const musicSettings = useMemo(
    () => ({
      ...AUDIO.music,
      ...config.settings.audio?.music,
    }),
    [config.settings.audio?.music]
  );

  const sfxSettings = useMemo(
    () => ({
      ...AUDIO.soundEffects,
      ...config.settings.audio?.soundEffects,
    }),
    [config.settings.audio?.soundEffects]
  );

  // Index narration once instead of repeatedly searching the manifest.
  const audioByScene = useMemo(() => {
    const result = new Map<
      string,
      AudioManifest["scenes"][number]
    >();

    if (audioManifest?.videoId !== config.id) {
      return result;
    }

    for (const audio of audioManifest.scenes) {
      if (!result.has(audio.sceneId)) {
        result.set(audio.sceneId, audio);
      }
    }

    return result;
  }, [audioManifest, config.id]);

  // Prepare scene data only when relevant configuration changes.
  const preparedScenes = useMemo(
    () =>
      timeline.map((item) => {
        const scene = item.scene;

        const candidate = audioByScene.get(scene.id);

        const sceneAudio =
          !scene.recordedNarration && candidate?.narration === scene.narration?.trim()
            ? candidate
            : undefined;

        const captionSettings = {
          ...CAPTIONS,
          ...config.settings.captions,
          ...scene.captions,
        };

        const recording = scene.recordedNarration;
        const narrationTrim = recording ? recordedNarrationFrames(recording, fps) : undefined;
        const recordedCaptions = recording?.captions && narrationTrim
          ? fitRecordedCaptions(recording.captions, narrationTrim.from / fps,
              Math.min(narrationTrim.to, narrationTrim.from + item.durationInFrames) / fps)
          : undefined;
        return {
          ...item,
          sceneAudio,
          narrationSrc: scene.recordedNarration?.src ?? sceneAudio?.audio,
          narrationTrim,
          recordedCaptions,
          captionSettings,
        };
      }),
    [
      timeline,
      audioByScene,
      config.settings.captions,
      fps,
    ]
  );

  const narrationRanges = useMemo(() => {
    const ranges: NarrationRange[] = [];

    if (
      !narrationSettings.enabled ||
      narrationSettings.volume <= 0
    ) {
      return ranges;
    }

    for (const item of preparedScenes) {
      const frames = item.narrationTrim
        ? item.narrationTrim.to - item.narrationTrim.from
        : Math.ceil((item.sceneAudio?.audioDuration ?? 0) * fps);
      if (frames <= 0) continue;

      ranges.push({
        startFrame: item.startFrame,
        endFrame: Math.min(
          item.endFrame,
          item.startFrame + frames
        ),
      });
    }

    return ranges;
  }, [preparedScenes, narrationSettings, fps]);

  return (
    <AbsoluteFill
      style={{
        fontFamily: BRAND.fonts.heading,
        overflow: "hidden",
      }}
    >
      <BackgroundMusic
        config={musicSettings}
        narrationRanges={narrationRanges}
      />

      {preparedScenes.map(
        ({
          scene,
          startFrame,
          durationInFrames,
          sceneAudio,
          narrationSrc,
          narrationTrim,
          recordedCaptions,
          captionSettings,
        }) => (
          <Sequence
            key={scene.id}
            name={scene.name}
            from={startFrame}
            durationInFrames={durationInFrames}
          >
            <SceneRenderer
              scene={scene}
              mediaAssets={mediaAssets}
              defaultBackground={
                config.settings.background
              }
            />

            {narrationSettings.enabled && narrationSrc && (
                <Narration
                  src={narrationSrc}
                  trim={narrationTrim}
                  volume={narrationSettings.volume}
                />
              )}

            {captionSettings.enabled && recordedCaptions && (
              <Captions groups={recordedCaptions} fontSize={captionSettings.fontSize}
                bottom={captionSettings.bottom} boxed />
            )}

            {sceneAudio?.timestamps &&
              captionSettings.enabled && (
                <SceneCaptions
                  src={sceneAudio.timestamps}
                  config={captionSettings}
                />
              )}

            <SoundEffects
              effects={scene.soundEffects ?? []}
              enabled={sfxSettings.enabled}
              volume={sfxSettings.volume}
            />
          </Sequence>
        )
      )}
    </AbsoluteFill>
  );
});
