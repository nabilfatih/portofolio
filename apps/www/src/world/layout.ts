export type Bounds = readonly [
  left: number,
  top: number,
  width: number,
  height: number,
];

// Coordinates are in the same 1,920 by 1,080 camera frame. The bleed gives
// the camera room to pan and lets the nearest planes travel farther.
export const world: Bounds = [-240, -120, 2400, 1320];
export const opening: Bounds = [940, -100, 1170, 850];
export const frame: Bounds = [0, 0, 1920, 1080];

export const shapes = {
  sky: [940, -100, 1170, 525],
  night: [940, -100, 1170, 525],
  clouds: [940, -74, 1170, 500],
  sun: [1302, 198, 360, 360],
  water: [940, 420, 1170, 320],
  glints: [1250, 420, 455, 266],
  islands: [940, 226, 1170, 244],
  beach: [940, 180, 1170, 565],
  skiff: [1262, 395, 146, 98],
  palm: [1744, 101, 284, 522],
  fronds: [1496, -124, 580, 565],
  fan: [1496, -124, 580, 565],
  room: world,
  curtain: [1675, -12, 432, 742],
  bookcase: [-240, -120, 591, 1048],
  spines: [16, 263, 266, 130],
  board: [294, 69, 560, 390],
  clock: [797, 48, 191, 170],
  lamp: [991, -119, 308, 407],
  bulb: [972, -72, 345, 412],
  ivy: [-170, -120, 673, 555],
  tendrils: [601, -120, 354, 334],
  trail: [88, -91, 322, 501],
  bed: [1192, 490, 967, 532],
  pillows: [1627, 535, 434, 220],
  cushion: [1634, 589, 311, 153],
  lip: [1695, 646, 263, 85],
  restHand: [1652, 643, 152, 81],
  tucked: [1227, 528, 531, 184],
  farLeg: [778, 753, 206, 391],
  farCalf: [707, 1012, 235, 423],
  nearLeg: [894, 753, 214, 391],
  nearCalf: [905, 1012, 210, 423],
  body: [750, 438, 392, 510],
  placket: [795, 411, 274, 523],
  pocket: [971, 599, 121, 145],
  duvet: [1215, 597, 908, 335],
  seat: [730, 386, 614, 804],
  cans: [769, 465, 333, 307],
  profile: [838, 267, 248, 238],
  portrait: [858, 290, 204, 219],
  features: [880, 348, 128, 124],
  tuft: [891, 260, 100, 58],
  hair: [797, 208, 335, 330],
  strands: [884, 303, 145, 118],
  table: [-240, 570, 1856, 630],
  display: [-142, 369, 650, 426],
  laptop: [-225, 559, 790, 441],
  boom: [480, 424, 279, 276],
  microphone: [612, 460, 162, 162],
  keyboard: [437, 653, 607, 234],
  shadow: [477, 659, 731, 238],
  farSleeve: [662, 476, 222, 243],
  farForearm: [639, 586, 165, 202],
  farHand: [526, 664, 216, 112],
  farPalm: [646, 710, 96, 142],
  nearSleeve: [998, 502, 168, 292],
  forearm: [894, 679, 324, 173],
  nearHand: [736, 720, 286, 143],
  nearPalm: [874, 759, 96, 142],
  cup: [227, 758, 310, 255],
  notes: [362, 818, 628, 270],
  envelope: [914, 821, 292, 181],
  tail: [1375, 733, 212, 344],
  cat: [1118, 672, 459, 312],
  leftEar: [1180, 737, 165, 134],
  rightEar: [1309, 697, 139, 145],
  catHead: [1160, 682, 302, 260],
  rays: [388, -10, 1456, 942],
  foliage: [1548, 661, 840, 689],
  leaves: [-386, 685, 773, 653],
  catAwake: [1160, 682, 302, 260],
} as const satisfies Record<string, Bounds>;

export type Plate = keyof typeof shapes;

export function placement(
  [x, y, w, h]: Bounds,
  [left, top, width, height]: Bounds = world
) {
  const ratio = (value: number, total: number) =>
    `${Number(((value / total) * 100).toFixed(5))}%`;
  return `left:${ratio(x - left, width)};top:${ratio(y - top, height)};width:${ratio(w, width)};height:${ratio(h, height)}`;
}
