
import { useEffect, useState } from "react";

import {
  delayRender,
  continueRender,
  cancelRender,
  staticFile,
} from "remotion";

import { Captions } from "./Captions";
import { CAPTIONS } from "../config/captions";

import {
  alignmentToWords,
  groupWords,
} from "./captionUtils";

import type {
  CaptionConfig,
  CaptionGroup,
  NarrationTimestamps,
} from "../types/audio";

type SceneCaptionsProps = {
  src: string;
  config?: CaptionConfig;
};

export const SceneCaptions: React.FC<
  SceneCaptionsProps
> = ({ src, config }) => {
  const settings = {
    ...CAPTIONS,
    ...config,
  };

  const maxWords = settings.maxWords;

  const [groups, setGroups] =
    useState<CaptionGroup[]>([]);

  const [handle] = useState(() =>
    delayRender("Loading narration timestamps")
  );

  useEffect(() => {
    const loadCaptions = async () => {
      try {
        const response = await fetch(
          staticFile(src)
        );

        if (!response.ok) {
          throw new Error(
            `Failed to load captions: ${src}`
          );
        }

        const data: NarrationTimestamps =
          await response.json();

        const alignment =
          data.alignment ??
          data.normalized_alignment;

        if (alignment) {
          const words =
            alignmentToWords(alignment);

          setGroups(
            groupWords(words, maxWords)
          );
        } else {
          setGroups([]);
        }

        continueRender(handle);
      } catch (error) {
        cancelRender(
          error instanceof Error
            ? error
            : new Error(String(error))
        );
      }
    };

    void loadCaptions();
  }, [src, maxWords, handle]);

  if (!settings.enabled) {
    return null;
  }

  return (
    <Captions
      groups={groups}
      fontSize={settings.fontSize}
      bottom={settings.bottom}
      color={settings.color}
      highlightColor={settings.highlightColor}
    />
  );
};
