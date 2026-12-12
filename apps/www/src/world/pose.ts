import { mix } from "./camera.ts";
import { clamp, smooth } from "./weather.ts";

interface Key {
  readonly size: number;
  readonly t: number;
  readonly tilt: number;
  readonly x: number;
  readonly y: number;
}

type Axis = Exclude<keyof Key, "t">;

// The root sits at the upper spine. Lean into the palms before rising,
// turn into the aisle, then shift the weight onto the far side of the bed.
const keys: readonly Key[] = [
  { t: 0, x: 946, y: 420, size: 1, tilt: 0 },
  { t: 0.044, x: 949, y: 417, size: 1, tilt: 0.65 },
  { t: 0.111, x: 934, y: 431, size: 1.004, tilt: -3.2 },
  { t: 0.173, x: 953, y: 373, size: 0.947, tilt: -4.4 },
  { t: 0.24, x: 1002, y: 328, size: 0.841, tilt: -1.6 },
  { t: 0.332, x: 1119, y: 327, size: 0.733, tilt: 2 },
  { t: 0.427, x: 1264, y: 311, size: 0.646, tilt: 2.8 },
  { t: 0.512, x: 1396, y: 286, size: 0.584, tilt: 1.7 },
  { t: 0.581, x: 1506, y: 294, size: 0.548, tilt: -1.1 },
  { t: 0.618, x: 1535, y: 303, size: 0.53, tilt: -3.6 },
  { t: 0.691, x: 1529, y: 417, size: 0.507, tilt: -9.1 },
  { t: 0.727, x: 1533, y: 463, size: 0.5, tilt: -8.3 },
  { t: 0.765, x: 1541, y: 459, size: 0.496, tilt: -3.7 },
  { t: 0.819, x: 1630, y: 482, size: 0.491, tilt: 18 },
  { t: 0.874, x: 1727, y: 552, size: 0.484, tilt: 51 },
  { t: 0.923, x: 1763, y: 621, size: 0.475, tilt: 71 },
  { t: 0.958, x: 1770, y: 646, size: 0.47, tilt: 79 },
  { t: 1, x: 1773, y: 639, size: 0.47, tilt: 77 },
];

// A shared tangent passes each joint through a key without a one-frame
// change in speed. At a reversal, decelerate all the way to rest.
function slope(axis: Axis, a: Key, b: Key, c: Key) {
  if (a === b || b === c) {
    return 0;
  }
  const left = (b[axis] - a[axis]) / (b.t - a.t);
  const right = (c[axis] - b[axis]) / (c.t - b.t);
  return left * right > 0 ? (2 * left * right) / (left + right) : 0;
}

function track(time: number) {
  const t = clamp(time);
  const index = keys.findIndex((key) => key.t >= t);
  const b = keys[index];
  if (!b) {
    throw new Error("Missing destination pose");
  }
  const a = keys[index - 1] ?? b;
  if (a === b) {
    return b;
  }
  const previous = keys[index - 2] ?? a;
  const next = keys[index + 1] ?? b;
  const duration = b.t - a.t;
  const u = (t - a.t) / duration;
  const sample = (axis: Axis) => {
    const from = slope(axis, previous, a, b);
    const to = slope(axis, a, b, next);
    return (
      mix(a[axis], b[axis], smooth(u)) +
      duration * u * (1 - u) * ((1 - u) * from - u * to)
    );
  };
  return {
    x: sample("x"),
    y: sample("y"),
    size: sample("size"),
    tilt: sample("tilt"),
  };
}

export const toBedMs = 4580;
export const fromBedMs = 4210;
export const clearDesk = 0.235;

function walk(t: number, direction: number) {
  // Four alternating footfalls. Centring the weight over the planted foot
  // raises the pelvis twice per stride, with a delayed shoulder swing.
  const gait = clamp((t - 0.222) / 0.395);
  const phase = gait * Math.PI * 4;
  const stride = smooth(gait * 6) * smooth((1 - gait) * 6);
  // The straight stance leg travels back at close to the pace of the hips.
  // Its opposite knee flexes on the forward swing in either direction.
  const advance = Math.cos(phase);
  const step = Math.sin(phase) * (1 - 0.22 * advance * advance) * stride;
  const swing = Math.sin(phase - 0.48 * direction) * stride;
  const rise = 0.5 + 0.5 * Math.cos(phase * 2 - 0.42 * direction);
  return {
    step,
    stride,
    swing,
    sway: Math.sin(phase - 0.19) * stride,
    lift: rise * stride * 11,
    nearKnee: smooth(-advance) * stride * direction,
    farKnee: smooth(advance) * stride * direction,
  };
}

export type Pose = ReturnType<typeof poseAt>;

export function poseAt(t: number, direction = 1) {
  const key = track(t);
  const { step, stride, swing, sway, lift, nearKnee, farKnee } = walk(
    t,
    direction
  );
  const returning = (1 - direction) * 0.5;
  const pushOff =
    returning * smooth((1 - t) / 0.138) * smooth((t - 0.71) / 0.098);
  const balance =
    returning * smooth((t - 0.554) / 0.14) * smooth((0.778 - t) / 0.09);
  const turn = smooth((t - 0.065) / 0.189) * (1 - smooth((t - 0.545) / 0.185));
  const tilt = key.tilt + 1.38 * sway - 10.4 * pushOff - 5.2 * balance;
  const radians = (tilt * Math.PI) / 180;
  const transfer = smooth((t - 0.653) / 0.071);
  const recline = smooth((t - 0.747) / 0.217);
  // A fixed seat point supports the spine. The pelvis compresses the
  // mattress before the shoulders descend. On waking the elbow leads.
  const sink = 6.4 * Math.exp(-(((t - 0.731) / 0.022) ** 2));
  const hipX = mix(
    1565,
    1773 - Math.sin((77 * Math.PI) / 180) * 435 * 0.47,
    recline
  );
  const hipY =
    mix(674, 639 + Math.cos((77 * Math.PI) / 180) * 435 * 0.47, recline) + sink;
  const x = mix(
    key.x + sway * 3 - balance * 7,
    hipX + Math.sin(radians) * 435 * key.size,
    transfer
  );
  const y = mix(
    key.y - lift + balance * 7,
    hipY - Math.cos(radians) * 435 * key.size,
    transfer
  );
  const bend = 34 * smooth((t - 0.59) / 0.17) - 15 * smooth((t - 0.82) / 0.15);
  const settle = smooth((t - 0.777) / 0.184);
  const nod = smooth(t / 0.11) * (1 - smooth((t - 0.115) / 0.127));
  const brace = smooth((t - 0.607) / 0.126) * (1 - smooth((t - 0.773) / 0.156));
  const sit = smooth((t - 0.588) / 0.147) * smooth((0.89 - t) / 0.15);
  return {
    x,
    y,
    tilt,
    size: key.size,
    step,
    sway,
    swing,
    lift,
    stride,
    returning,
    pushOff,
    balance,
    sit,
    // The thighs move toward the foot of the bed first. The ankles
    // trail the knees until he has rolled onto his side.
    nearThigh: 14 * step - 13 * nearKnee + 11 * sit,
    farThigh: -14 * step - 13 * farKnee + 5 * sit,
    nearKnee: 25 * nearKnee - 36 * sit,
    farKnee: 25 * farKnee - 28 * sit,
    standing: smooth((t - 0.118) / 0.172) * smooth((0.923 - t) / 0.213),
    facing: direction * turn,
    hipAngle: (74.5 + 3.5 * settle - tilt) * smooth((t - 0.58) / 0.24),
    legProjection: Math.cos((bend * Math.PI) / 180),
    reach: smooth((t - 0.037) / 0.16),
    lower: smooth((t - clearDesk) / 0.104),
    tuck: smooth((t - 0.606) / 0.17),
    brace,
    turn,
    nod,
    settle,
  };
}
