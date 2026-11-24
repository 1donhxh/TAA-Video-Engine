
import { Audio, staticFile } from "remotion";

type NarrationProps = {
  src: string;
  volume?: number;
};

export const Narration: React.FC<NarrationProps> = ({
  src,
  volume = 1,
}) => {
  return (
    <Audio
      src={staticFile(src)}
      volume={volume}
    />
  );
};
