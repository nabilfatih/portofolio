import type { Plate } from "#www/src/world/layout";
import {
  farForearm,
  farHand,
  farSleeve,
  forearm,
  nearHand,
  nearSleeve,
} from "./arms.ts";
import { bed, cushion, duvet, pillowLip, pillows, tuckedCover } from "./bed.ts";
import { board, clockBase } from "./board.ts";
import { bookcase, favourites, greenery } from "./books.ts";
import { cat, catHead, leftEar, rightEar, tail } from "./cat.ts";
import { chair, headphones, torso } from "./clothes.ts";
import {
  beach,
  clouds,
  evening,
  glints,
  islands,
  ocean,
  palm,
  skiff,
  sun,
} from "./coast.ts";
import { desktop, keyboard, keyboardShadow } from "./desk.ts";
import { boom, display, laptop, microphone } from "./equipment.ts";
import { bulbGlow, foreground, leftLeaves, shadeLamp } from "./garden.ts";
import { move } from "./ink.ts";
import { night, sunbeam } from "./light.ts";
import { faceBase, features, fringe, strands, tuft } from "./portrait.ts";
import { curtain, room } from "./room.ts";
import { coffee, envelope, notes } from "./stationery.ts";
import { farLeg, nearLeg, shirtHem } from "./travel.ts";

// In paint order. Each plate has its own local definitions and can be
// rasterised alone. The interactive rig keeps the same stacking order.
export const plates = {
  sky: evening,
  night,
  clouds,
  sun,
  water: ocean,
  glints,
  islands,
  beach,
  skiff,
  palm,
  room,
  curtain,
  bookcase,
  spines: favourites,
  board,
  clock: clockBase,
  lamp: () => move(1140, 108, shadeLamp(), 0, 0.85),
  bulb: () => move(1140, 108, bulbGlow(), 0, 0.85),
  ivy: greenery,
  bed,
  pillows,
  cushion,
  seat: chair,
  farLeg,
  nearLeg,
  jacket: shirtHem,
  body: torso,
  cans: headphones,
  portrait: faceBase,
  features: () => features(),
  tuft,
  hair: fringe,
  strands,
  lip: pillowLip,
  tucked: tuckedCover,
  duvet,
  table: desktop,
  display,
  laptop,
  boom,
  microphone,
  keyboard,
  shadow: keyboardShadow,
  farForearm,
  farSleeve,
  farHand,
  forearm,
  nearHand,
  nearSleeve,
  cup: coffee,
  notes,
  envelope,
  tail,
  cat,
  leftEar,
  rightEar,
  catHead,
  catAwake: () => catHead(true),
  rays: sunbeam,
  foliage: foreground,
  leaves: leftLeaves,
} satisfies Record<Plate, () => string>;

export const hidden = new Set<Plate>([
  "night",
  "farLeg",
  "nearLeg",
  "jacket",
  "catAwake",
  "cushion",
  "lip",
  "tucked",
]);
