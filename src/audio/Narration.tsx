
import { Audio } from "remotion";
import { resolveAudioSource } from "./resolveAudioSource";

type NarrationProps = {
  src: string;
  volume?: number;
  trim?: { from: number; to: number };
};

export const Narration: React.FC<NarrationProps> = ({
  src,
  volume = 1,
  trim,
}) => {
  return (
    <Audio
      src={resolveAudioSource(src)}
      volume={volume}
      trimBefore={trim?.from}
      durationInFrames={trim ? trim.to - trim.from : undefined}
    />
  );
};
