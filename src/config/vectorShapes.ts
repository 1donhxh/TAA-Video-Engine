
 // Coordinates use the default pixel dimensions.
 // Even-odd subpaths cut out screens and other details.

export const vectorShapes = {
  arrow: {
    width: 240,
    height: 80,
    path: "M0 28 H150 V0 L240 40 L150 80 V52 H0 Z",
  },

  phone: {
    width: 96,
    height: 176,
    path: "M18 0 H78 Q96 0 96 18 V158 Q96 176 78 176 H18 Q0 176 0 158 V18 Q0 0 18 0 Z M9 17 H32 Q33 23 38 23 H58 Q63 23 64 17 H87 V151 H9 Z M36 161 H60 V165 H36 Z",
  },

  laptop: {
    width: 240,
    height: 150,
    path: "M26 0 H214 Q220 0 220 6 V120 H20 V6 Q20 0 26 0 Z M30 10 H210 V110 H30 Z M20 126 H220 L240 145 Q238 150 228 150 H12 Q2 150 0 145 Z M98 130 H142 L145 135 H95 Z",
  },

  triangle: {
    width: 160,
    height: 140,
    path: "M80 0 L160 140 H0 Z",
  },

  star: {
    width: 160,
    height: 160,
    path: "M80 0 L103 51 L160 59 L118 99 L129 156 L80 129 L31 156 L42 99 L0 59 L57 51 Z",
  },

  monitor: {
    width: 240,
    height: 180,
    path: "M10 0 H230 Q240 0 240 10 V132 Q240 142 230 142 H10 Q0 142 0 132 V10 Q0 0 10 0 Z M12 12 H228 V122 H12 Z M105 142 H135 V168 H180 V180 H60 V168 H105 Z",
  },

  tablet: {
    width: 144,
    height: 192,
    path: "M16 0 H128 Q144 0 144 16 V176 Q144 192 128 192 H16 Q0 192 0 176 V16 Q0 0 16 0 Z M10 14 H134 V174 H10 Z M60 181 H84 V185 H60 Z",
  },
} as const;

export type VectorShapeId = keyof typeof vectorShapes;

export function isVectorShape(id: string): id is VectorShapeId {
  return Object.hasOwn(vectorShapes, id);
}
