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
  { t: 0.056, x: 950, y: 418, size: 1, tilt: 0.8 },
  { t: 0.118, x: 937, y: 435, size: 1.002, tilt: -3.8 },
  { t: 0.181, x: 960, y: 382, size: 0.94, tilt: -5 },
  { t: 0.255, x: 1007, y: 338, size: 0.81, tilt: -1.6 },
  { t: 0.345, x: 1124, y: 334, size: 0.715, tilt: 1.6 },
  { t: 0.43, x: 1256, y: 312, size: 0.647, tilt: 3 },
  { t: 0.51, x: 1385, y: 277, size: 0.595, tilt: 2.2 },
  { t: 0.586, x: 1499, y: 275, size: 0.55, tilt: 0.6 },
  { t: 0.633, x: 1544, y: 293, size: 0.524, tilt: 2.4 },
  { t: 0.695, x: 1539, y: 420, size: 0.505, tilt: -5.5 },
  { t: 0.73, x: 1531, y: 466, size: 0.5, tilt: -7 },
  { t: 0.756, x: 1541, y: 460, size: 0.497, tilt: -4 },
  { t: 0.811, x: 1630, y: 482, size: 0.492, tilt: 18 },
  { t: 0.869, x: 1727, y: 552, size: 0.485, tilt: 51 },
  { t: 0.923, x: 1763, y: 621, size: 0.476, tilt: 71 },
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

export const toBedMs = 3940;
export const fromBedMs = 3680;
export const clearDesk = 0.235;

export function poseAt(t: number) {
  const key = track(t);
  const gait = clamp((t - 0.234) / 0.373);
  const step =
    Math.sin(gait * Math.PI * 3) * smooth(gait * 7) * smooth((1 - gait) * 7);
  const stride = smooth((t - 0.22) / 0.116) * (1 - smooth((t - 0.57) / 0.105));
  const sway = Math.sin(gait * Math.PI * 3 - 0.6) * stride;
  const tilt = key.tilt + step * 1.15;
  const lift = step * step * 9.2;
  const radians = (tilt * Math.PI) / 180;
  const transfer = smooth((t - 0.66) / 0.072);
  const recline = smooth((t - 0.75) / 0.216);
  // Pivot around the seated pelvis, not the face. The mattress yields
  // under the hips first, then the pillow takes the head's weight.
  const sink = 6.4 * Math.exp(-(((t - 0.731) / 0.016) ** 2));
  const hipX = mix(
    1565,
    1773 - Math.sin((77 * Math.PI) / 180) * 435 * 0.47,
    recline
  );
  const hipY =
    mix(674, 639 + Math.cos((77 * Math.PI) / 180) * 435 * 0.47, recline) + sink;
  const x = mix(key.x, hipX + Math.sin(radians) * 435 * key.size, transfer);
  const y = mix(
    key.y - lift,
    hipY - Math.cos(radians) * 435 * key.size,
    transfer
  );
  const bend = 34 * smooth((t - 0.59) / 0.17) - 15 * smooth((t - 0.82) / 0.15);
  const turn = smooth((t - 0.02) / 0.135) * (1 - smooth((t - 0.625) / 0.157));
  const settle = smooth((t - 0.79) / 0.16);
  const nod = smooth(t / 0.115) * (1 - smooth((t - 0.12) / 0.136));
  const brace = smooth((t - 0.63) / 0.1) * (1 - smooth((t - 0.765) / 0.145));
  return {
    x,
    y,
    tilt,
    size: key.size,
    step,
    sway,
    lift,
    stride,
    width: Math.cos(((stride * 30 + 6 * sway) * Math.PI) / 180),
    hipAngle: (74.5 + 3.5 * settle - tilt) * smooth((t - 0.58) / 0.24),
    legProjection: Math.cos((bend * Math.PI) / 180),
    reach: smooth((t - 0.037) / 0.16),
    lower: smooth((t - clearDesk) / 0.117),
    tuck: smooth((t - 0.61) / 0.16),
    brace,
    turn,
    nod,
    settle,
  };
}
