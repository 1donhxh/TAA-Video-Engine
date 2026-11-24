
import { BRAND } from "./brand";
import type { CaptionConfig } from "../types/audio";

export const CAPTIONS: Required<CaptionConfig> = {
  enabled: true,
  bottom: 120,
  fontSize: 38,
  maxWords: 4,
  color: BRAND.colors.black,
  highlightColor: "#D49B00",
};
