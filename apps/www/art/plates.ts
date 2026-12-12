import { pendant } from "#www/src/world/geometry";
import type { Plate } from "#www/src/world/layout";
import {
  farForearm,
  farHand,
  farSleeve,
  forearm,
  nearHand,
  nearSleeve,
  relaxedHand,
} from "./arms.ts";
import {
  bed,
  cushion,
  duvet,
  pillowLip,
  pillows,
  restingHand,
  tuckedCover,
} from "./bed.ts";
import { board, clockBase } from "./board.ts";
import { bookcase, favourites, greenery, tendrils, trail } from "./books.ts";
import { cat, catHead, leftEar, rightEar, tail } from "./cat.ts";
import { chair, headphones, pocket } from "./clothes.ts";
import {
  beach,
  clouds,
  crown,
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
import {
  faceBase,
  features,
  fringe,
  profile,
  strands,
  tuft,
} from "./portrait.ts";
import { curtain, room } from "./room.ts";
import { coffee, envelope, notes } from "./stationery.ts";
import {
  farCalf,
  farLeg,
  nearCalf,
  nearLeg,
  placket,
  torso,
} from "./travel.ts";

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
  fronds: () => crown(false),
  fan: () => crown(true),
  room,
  curtain,
  bookcase,
  spines: favourites,
  board,
  clock: clockBase,
  lamp: () => move(pendant.x, pendant.y, shadeLamp(), 0, pendant.scale),
  bulb: () => move(pendant.x, pendant.y, bulbGlow(), 0, pendant.scale),
  ivy: greenery,
  trail,
  tendrils,
  bed,
  pillows,
  cushion,
  seat: chair,
  farCalf,
  farLeg,
  nearCalf,
  nearLeg,
  body: torso,
  placket,
  pocket,
  profile,
  portrait: faceBase,
  features: () => features(),
  tuft,
  hair: fringe,
  strands,
  lip: pillowLip,
  restHand: restingHand,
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
  farPalm: () => relaxedHand(false),
  forearm,
  nearHand,
  nearPalm: () => relaxedHand(true),
  nearSleeve,
  cans: headphones,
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
  "farCalf",
  "farLeg",
  "nearCalf",
  "nearLeg",
  "nearPalm",
  "farPalm",
  "catAwake",
  "cushion",
  "lip",
  "restHand",
  "tucked",
]);
