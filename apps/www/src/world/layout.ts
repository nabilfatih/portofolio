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
  palm: [1500, -80, 560, 660],
  room: world,
  curtain: [1675, -12, 432, 742],
  bookcase: [-240, -120, 591, 1048],
  board: [294, 69, 560, 390],
  clock: [797, 48, 191, 170],
  lamp: [991, -119, 308, 407],
  bulb: [972, -72, 345, 412],
  ivy: [-170, -120, 1084, 555],
  bed: [1192, 490, 967, 532],
  pillows: [1627, 535, 434, 220],
  cushion: [1634, 589, 311, 153],
  lip: [1695, 646, 263, 85],
  tucked: [1227, 528, 531, 184],
  farLeg: [710, 754, 290, 700],
  nearLeg: [875, 754, 290, 700],
  jacket: [725, 590, 445, 411],
  duvet: [1215, 597, 908, 335],
  seat: [730, 386, 614, 804],
  body: [583, 390, 640, 548],
  cans: [769, 465, 333, 307],
  portrait: [797, 208, 335, 330],
  features: [867, 315, 154, 156],
  tuft: [878, 222, 130, 77],
  hair: [797, 208, 335, 330],
  strands: [872, 262, 185, 143],
  table: [-240, 570, 1856, 630],
  display: [-142, 369, 650, 426],
  laptop: [-225, 559, 790, 441],
  boom: [480, 424, 279, 276],
  microphone: [612, 460, 162, 162],
  keyboard: [437, 653, 607, 234],
  shadow: [477, 659, 731, 238],
  farSleeve: [654, 506, 208, 247],
  farForearm: [650, 620, 148, 160],
  farHand: [526, 664, 216, 112],
  nearSleeve: [1020, 511, 191, 274],
  forearm: [894, 679, 324, 173],
  nearHand: [706, 709, 342, 147],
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

// Only surfaces with soft edges or distant detail have smaller variants.
// The face, hands, printed pages, icons and clock keep their full resolution.
export const compactScale: Partial<Record<Plate, number>> = {
  sky: 0.38,
  night: 0.67,
  clouds: 0.58,
  sun: 0.52,
  water: 0.7,
  glints: 0.72,
  islands: 0.66,
  beach: 0.68,
  palm: 0.7,
  room: 0.58,
  curtain: 0.76,
  ivy: 0.75,
  bulb: 0.5,
  bed: 0.8,
  pillows: 0.86,
  farLeg: 0.63,
  nearLeg: 0.63,
  jacket: 0.8,
  seat: 0.76,
  table: 0.67,
  display: 0.94,
  laptop: 0.98,
  shadow: 0.54,
  foliage: 0.77,
  leaves: 0.68,
  duvet: 0.91,
};

export function placement(
  [x, y, w, h]: Bounds,
  [left, top, width, height]: Bounds = world
) {
  const ratio = (value: number, total: number) =>
    `${Number(((value / total) * 100).toFixed(5))}%`;
  return `left:${ratio(x - left, width)};top:${ratio(y - top, height)};width:${ratio(w, width)};height:${ratio(h, height)}`;
}
