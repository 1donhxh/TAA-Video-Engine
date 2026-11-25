
export type SceneAudio = {
  sceneId: string;
  narration: string;
  audio: string;
  timestamps: string | null;
  audioDuration: number;
  sceneDuration: number;
  overflow: boolean;
};

export type AudioManifest = {
  videoId: string;
  provider: string;
  scenes: SceneAudio[];
};

export type CaptionWord = {
  text: string;
  start: number;
  end: number;
};

export type CaptionGroup = {
  words: CaptionWord[];
  start: number;
  end: number;
};

export type CharacterAlignment = {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
};

export type NarrationTimestamps = {
  alignment: CharacterAlignment | null;
  normalized_alignment: CharacterAlignment | null;
};

export type CaptionConfig = {
  enabled?: boolean;
  bottom?: number;
  fontSize?: number;
  maxWords?: number;
  color?: string;
  highlightColor?: string;
};


export type MusicConfig = {
  enabled?: boolean;
  src?: string;
  name?: string;
  durationInSeconds?: number;
  volume?: number;
  duckingEnabled?: boolean;
  duckingVolume?: number;
  fadeInSeconds?: number;
  fadeOutSeconds?: number;
  loop?: boolean;
};

export type SoundEffectConfig = {
  id: string;
  src: string;
  start?: number;
  volume?: number;
};

export type RecordedNarration = {
  src: string;
  name: string;
  durationInSeconds: number;
  trimIn?: number;
  trimOut?: number;
  captions?: CaptionCue[];
};

export type CaptionCue = { start: number; end: number; text: string };

export type AudioConfig = {
  narration?: {
    enabled?: boolean;
    volume?: number;
  };
  music?: MusicConfig;
  soundEffects?: {
    enabled?: boolean;
    volume?: number;
  };
};
