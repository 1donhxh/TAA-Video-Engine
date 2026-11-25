
import { Audio, staticFile } from "remotion";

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
      src={/^data:audio\/(mpeg|wav|x-wav|wave|mp4|ogg|aac|webm);base64,/i.test(src) ? src : staticFile(src)}
      volume={volume}
      trimBefore={trim?.from}
      durationInFrames={trim ? trim.to - trim.from : undefined}
    />
  );
};
