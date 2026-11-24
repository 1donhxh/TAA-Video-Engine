
export const BRAND = {
  name: "The Animated Answer",

  colors: {
    black: "#222222",
    ivory: "#FAF7EE",
    yellow: "#FBC32E",
    navy: "#101827",
    white: "#FFFFFF",
    red: "#C8103D",
    green: "#22C55E",
    gray: "#EDEEF1",
    muted: "#94A3B8",
  },

  fonts: {
    heading: "Arial, sans-serif",
    body: "Arial, sans-serif",
    numbers: "Arial, sans-serif",
  },

  video: {
    width: 720,
    height: 1280,
    fps: 30,
    defaultDuration: 60,
  },

  animation: {
    fast: 10,
    normal: 20,
    slow: 30,
  },

  mascot: {
    bodyColor: "#222222",
    eyeColor: "#FFFFFF",
    glassesColor: "#FFFFFF",
    lightbulbColor: "#FBC32E",
  },
} as const;
