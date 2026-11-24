
export const AUDIO = {
  narration: {
    enabled: true,
    volume: 1.0,
  },

  music: {
    enabled: true,
    volume: 0.12,
    duckingEnabled: true,
    duckingVolume: 0.05,
    fadeInSeconds: 1.5,
    fadeOutSeconds: 2,
    loop: true,
  },

  soundEffects: {
    enabled: true,
    volume: 0.25,
  },
} as const;
