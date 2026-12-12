import type { Bounds, Plate } from "#www/src/world/layout";

// Both compositors can use a bitmap when a vector fails to decode.
// Fine seams, lettering and expressions need more samples at 3.8x.
// The larger air and lighting layers carry little high-frequency detail.
const samples: Partial<Record<Plate, number>> = {
  profile: 2,
  portrait: 3,
  features: 3,
  hair: 2.5,
  strands: 2.5,
  tuft: 2,
  board: 3.5,
  bookcase: 1,
  spines: 6,
  clock: 2.5,
  notes: 2.75,
  envelope: 4,
  skiff: 2.5,
  catHead: 2.5,
  catAwake: 2.5,
  leftEar: 2,
  rightEar: 2,
  cans: 2,
  nearHand: 2,
  farHand: 2,
  keyboard: 1.75,
  display: 1.5,
  laptop: 1.5,
  body: 1.25,
  placket: 2,
  room: 0.62,
  table: 0.7,
  water: 0.8,
  beach: 0.85,
  islands: 0.85,
  rays: 0.26,
  sun: 0.67,
  bulb: 0.5,
};

export function sampling(name: Plate, [, , width, height]: Bounds) {
  return samples[name] ?? Math.min(1.35, 672 / Math.max(width, height));
}
