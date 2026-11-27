
 // Shared vector shape definitions.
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

  controller: {
    width: 240,
    height: 144,
    path: "M65 8 H175 Q207 8 220 44 L237 106 Q246 144 215 144 Q199 144 169 110 H71 Q41 144 25 144 Q-6 144 3 106 L20 44 Q33 8 65 8 Z M54 32 H70 V51 H89 V67 H70 V86 H54 V67 H35 V51 H54 Z M178 27 A9 9 0 1 0 178 45 A9 9 0 1 0 178 27 Z M200 49 A9 9 0 1 0 200 67 A9 9 0 1 0 200 49 Z M156 49 A9 9 0 1 0 156 67 A9 9 0 1 0 156 49 Z M178 71 A9 9 0 1 0 178 89 A9 9 0 1 0 178 71 Z",
  },

  headphones: {
    width: 180,
    height: 180,
    path: "M8 106 V82 A82 82 0 0 1 172 82 V106 Q180 110 180 122 V158 Q180 180 158 180 H143 Q130 180 130 166 V116 Q130 102 143 102 H154 V82 A64 64 0 0 0 26 82 V102 H37 Q50 102 50 116 V166 Q50 180 37 180 H22 Q0 180 0 158 V122 Q0 110 8 106 Z",
  },

  smartwatch: {
    width: 120,
    height: 200,
    path: "M42 0 H78 Q90 0 90 12 V43 H96 Q112 43 112 59 V83 H120 V104 H112 V141 Q112 157 96 157 H90 V188 Q90 200 78 200 H42 Q30 200 30 188 V157 H24 Q8 157 8 141 V59 Q8 43 24 43 H30 V12 Q30 0 42 0 Z M30 56 H90 Q100 56 100 66 V134 Q100 144 90 144 H30 Q20 144 20 134 V66 Q20 56 30 56 Z M51 174 H69 V182 H51 Z",
  },

  "air-conditioner": {
    width: 240,
    height: 100,
    path: "M12 0 H228 Q240 0 240 12 V88 Q240 100 228 100 H12 Q0 100 0 88 V12 Q0 0 12 0 Z M14 66 H226 V84 H14 Z M184 20 H220 V32 H184 Z",
  },

  battery: {
    width: 240,
    height: 120,
    path: "M12 0 H208 Q220 0 220 12 V36 H240 V84 H220 V108 Q220 120 208 120 H12 Q0 120 0 108 V12 Q0 0 12 0 Z M12 12 H208 V108 H12 Z M24 24 H132 V96 H24 Z",
  },

  router: {
    width: 240,
    height: 160,
    path: "M20 12 H32 V104 H20 Z M208 12 H220 V104 H208 Z M12 104 H228 Q240 104 240 116 V148 Q240 160 228 160 H12 Q0 160 0 148 V116 Q0 104 12 104 Z M20 124 H34 V138 H20 Z M46 124 H60 V138 H46 Z M72 124 H86 V138 H72 Z M68 34 Q120 -10 172 34 L162 44 Q120 8 78 44 Z M88 54 Q120 26 152 54 L142 64 Q120 44 98 64 Z M110 76 A10 10 0 1 0 130 76 A10 10 0 1 0 110 76 Z",
  },

  television: {
    width: 240,
    height: 160,
    path: "M10 0 H230 Q240 0 240 10 V130 Q240 140 230 140 H10 Q0 140 0 130 V10 Q0 0 10 0 Z M10 10 H230 V130 H10 Z M44 140 H62 L44 160 H26 Z M178 140 H196 L214 160 H196 Z",
  },
} as const;

export type VectorShapeId = keyof typeof vectorShapes;

export function isVectorShape(id: string): id is VectorShapeId {
  return Object.hasOwn(vectorShapes, id);
}
