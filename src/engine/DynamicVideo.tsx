
import { AbsoluteFill, Sequence } from "remotion";

import { BRAND } from "../config/brand";
import { CAPTIONS } from "../config/captions";
import { AUDIO } from "../config/audio";

import { SceneRenderer } from "./SceneRenderer";
import { calculateTimeline } from "./calculateTimeline";

import { Narration } from "../audio/Narration";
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

export const DynamicVideo: React.FC<
  DynamicVideoProps
> = ({ config, audioManifest }) => {
  const timeline = calculateTimeline(config);
  const fps = config.settings.fps;

  const narrationSettings = {
    ...AUDIO.narration,
    ...config.settings.audio?.narration,
  };

  const musicSettings = {
    ...AUDIO.music,
    ...config.settings.audio?.music,
  };

  const sfxSettings = {
    ...AUDIO.soundEffects,
    ...config.settings.audio?.soundEffects,
  };

  const getSceneAudio = (
    sceneId: string,
    narration?: string
  ) => {
    if (audioManifest?.videoId !== config.id) {
      return undefined;
    }

    return audioManifest.scenes.find(
      (audio) =>
        audio.sceneId === sceneId &&
        audio.narration === narration?.trim()
    );
  };

  const narrationRanges: NarrationRange[] = [];

  if (
    narrationSettings.enabled &&
    narrationSettings.volume > 0
  ) {
    for (const item of timeline) {
      const sceneAudio = getSceneAudio(
        item.scene.id,
        item.scene.narration
      );

      if (sceneAudio) {
        narrationRanges.push({
          startFrame: item.startFrame,
          endFrame: Math.min(
            item.endFrame,
            item.startFrame +
              Math.ceil(
                sceneAudio.audioDuration * fps
              )
          ),
        });
      }
    }
  }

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

      {timeline.map(
        ({
          scene,
          startFrame,
          durationInFrames,
        }) => {
          const sceneAudio = getSceneAudio(
            scene.id,
            scene.narration
          );

          const captionSettings = {
            ...CAPTIONS,
            ...config.settings.captions,
            ...scene.captions,
          };

          return (
            <Sequence
              key={scene.id}
              name={scene.name}
              from={startFrame}
              durationInFrames={durationInFrames}
            >
              <SceneRenderer
                scene={scene}
                defaultBackground={
                  config.settings.background
                }
              />

              {sceneAudio &&
                narrationSettings.enabled && (
                  <Narration
                    src={sceneAudio.audio}
                    volume={narrationSettings.volume}
                  />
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
          );
        }
      )}
    </AbsoluteFill>
  );
};
