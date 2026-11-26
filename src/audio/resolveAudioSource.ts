import { staticFile } from "remotion";

export function resolveAudioSource(source: string): string {
  return /^data:audio\/(mpeg|wav|x-wav|wave|mp4|ogg|aac|webm);base64,/i.test(source)
    ? source
    : staticFile(source);
}
