// Level layout. Tiles: 0 empty, 1 solid, 2 one-way platform.
export const T = 16, VW = 320, VH = 224;
export const COLS = 260, ROWS = 14;
export const INDOORS_X = 118 * T;
export const ARENAS = [
  { name: 'pruner', x: 96 * T },
  { name: 'boiler', x: 240 * T },
];
export const CHECKPOINTS = [40, 119 * T, 231 * T];

// [first column, last column, top row]; the gaps between are pits
const GROUND = [
  [0, 21, 10], [25, 32, 10], [33, 40, 9], [47, 61, 10], [62, 70, 8], [77, 128, 10],
  [133, 146, 10], [159, 165, 10], [166, 169, 8], [170, 175, 10], [179, 196, 10],
  [207, 225, 10], [229, 259, 10],
];
// [first column, row, length]
const PLATFORMS = [
  [10, 7, 5], [27, 7, 4], [31, 5, 5], [43, 9, 2], [50, 7, 5], [56, 5, 4], [73, 8, 2],
  [80, 7, 4], [86, 7, 4], [99, 7, 3], [109, 7, 3],
  [122, 7, 4], [135, 7, 4], [140, 5, 5], [148, 9, 3], [152, 8, 3], [156, 9, 2],
  [161, 7, 3], [181, 7, 5], [187, 5, 5], [198, 9, 2], [201, 8, 2], [204, 9, 2],
  [210, 7, 4], [216, 7, 4], [213, 4, 4], [242, 8, 3], [246, 6, 3],
];

export function buildTiles() {
  const tiles = new Uint8Array(COLS * ROWS);
  for (const [a, b, top] of GROUND)
    for (let c = a; c <= b; c++) for (let r = top; r < ROWS; r++) tiles[r * COLS + c] = 1;
  for (const [c0, r, n] of PLATFORMS) for (let c = c0; c < c0 + n; c++) tiles[r * COLS + c] = 2;
  return tiles;
}

// [type, column, row the feet rest on, extra]
export const SPAWNS = [
  ['crate', 13, 7, 'fan'], ['trundler', 18, 10], ['pot', 29, 10], ['sprinkler', 34, 5],
  ['trundler', 38, 9], ['seedwing', 43, 6], ['seedwing', 46, 5], ['sprinkler', 53, 7],
  ['crate', 58, 5, 'lance'], ['pot', 59, 10], ['snapper', 65, 8], ['sprinkler', 69, 8],
  ['seedwing', 74, 5], ['seedwing', 77, 4], ['snapper', 80, 10], ['sprinkler', 82, 7],
  ['crate', 88, 7, 'seek'], ['pot', 90, 10],
  ['sprinkler', 124, 7], ['pot', 127, 10], ['crate', 137, 7, 'ember'], ['snapper', 138, 10],
  ['sprinkler', 143, 5], ['pot', 144, 10], ['seedwing', 150, 5], ['seedwing', 154, 4],
  ['seedwing', 158, 5], ['sprinkler', 168, 8], ['snapper', 172, 10], ['trundler', 174, 10],
  ['crate', 183, 7, 'fan'], ['sprinkler', 190, 5], ['pot', 186, 10], ['snapper', 193, 10],
  ['seedwing', 200, 4], ['seedwing', 205, 5], ['sprinkler', 211, 7], ['sprinkler', 218, 7],
  ['crate', 214, 4, 'lance'], ['pot', 216, 10], ['pot', 221, 10], ['snapper', 224, 10],
  ['crate', 233, 10, 'seek'],
].map(([type, c, r, extra]) => ({ type, x: c * T + 8, y: r * T, extra }))
  .sort((a, b) => a.x - b.x);

// Stretches where trundlers keep rolling in from the right
export const WAVES = [
  { from: 8 * T, to: 20 * T, every: 150 }, { from: 47 * T, to: 60 * T, every: 140 },
  { from: 78 * T, to: 88 * T, every: 130 }, { from: 119 * T, to: 126 * T, every: 140 },
  { from: 160 * T, to: 174 * T, every: 130 }, { from: 179 * T, to: 194 * T, every: 120 },
  { from: 207 * T, to: 222 * T, every: 105 },
];
