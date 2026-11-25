
import type { DynamicVideoConfig } from "../types/scene";

export const defaultConfig: DynamicVideoConfig = {
  id: "preview",
  title: "The Animated Answer",
  version: "1.0.0",

  settings: {
    width: 720,
    height: 1280,
    fps: 30,

    background: {
      type: "grid",
      color: "#EDEEF1",
      gridColor: "#B8BEC8",
      gridSize: 40,
      opacity: 0.35,
    },
  },

  scenes: [
    {
      id: "preview-scene",
      name: "Engine Preview",
      durationInSeconds: 5,

      elements: [
        {
          id: "heading",
          type: "text",
          text: "THE ANIMATED ANSWER",
          fontSize: 65,
          position: { x: 50, y: 30 },
          animation: "scale",
        },
        {
          id: "mascot",
          type: "mascot",
          pose: "eureka",
          size: 180,
          animation: "entrance",
          position: { x: 50, y: 55 },
          start: 15,
        },
        {
          id: "status",
          type: "text",
          text: "VIDEO ENGINE READY",
          fontSize: 35,
          color: "#D49B00",
          position: { x: 50, y: 75 },
          start: 30,
        },
      ],
    },
  ],
};
