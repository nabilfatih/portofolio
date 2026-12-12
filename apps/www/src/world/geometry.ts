/** Metres, measured away from the visitor. The origin is below the lens.
 * The far wall, the desk and the actors share one pinhole projection. */
export type Point3 = readonly [x: number, height: number, distance: number];
export type Point = readonly [x: number, y: number];

export const lens = { focal: 1650, height: 1.06, x: 960, horizon: 420 };
export const deskHeight = 0.74;
export const eyes: Point3 = [-0.022, 1.091, 2.18];

export function project([x, height, distance]: Point3): Point {
  const scale = lens.focal / distance;
  return [lens.x + x * scale, lens.horizon + (lens.height - height) * scale];
}

/** Recover a point on a horizontal plane from its position in the illustration. */
export function onPlane(x: number, y: number, height = deskHeight): Point3 {
  const distance = (lens.focal * (lens.height - height)) / (y - lens.horizon);
  return [((x - lens.x) * distance) / lens.focal, height, distance];
}

export const plus = (a: Point3, b: Point3, scale = 1): Point3 => [
  a[0] + scale * b[0],
  a[1] + scale * b[1],
  a[2] + scale * b[2],
];

export const dot3 = (a: Point3, b: Point3) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function unit(a: Point3): Point3 {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
}

// Local dimensions are in metres. The panel normal, including its pitch,
// points at the seated user's eyes. The visitor sees the cases and hinges.
function screen(
  center: Point3,
  width: number,
  height: number,
  thickness: number
) {
  const normal = unit(plus(eyes, center, -1));
  const across = unit([normal[2], 0, -normal[0]]);
  const forward = unit([normal[0], 0, normal[2]]);
  const up: Point3 = [
    -normal[1] * forward[0],
    Math.hypot(normal[0], normal[2]),
    -normal[1] * forward[2],
  ];
  const position = (u: number, v: number, depth = 0) =>
    plus(
      plus(plus(center, across, (u - 0.5) * width), up, (0.5 - v) * height),
      normal,
      depth
    );
  const surface = (u: number, v: number, depth = -thickness) =>
    project(position(u, v, depth));
  return {
    center,
    width,
    height,
    thickness,
    normal,
    across,
    up,
    forward,
    position,
    surface,
  };
}

// The monitor sits farther down the side of the desk. From either eye the
// inboard edge clears the far corner of the laptop, including its lid.
export const display = screen([-0.614, 0.95, 1.688], 0.47, 0.263, 0.024);

// 14-inch MacBook Pro, November 2023. Exterior dimensions in metres.
// The hinge sits on the chassis, below the thin display when closed.
export const macBook = {
  width: 0.3126,
  depth: 0.2212,
  chassis: 0.0115,
  lid: 0.004,
};
const lidCenter: Point3 = [-0.521, 0.856, 1.046];
const lidNormal = unit(plus(eyes, lidCenter, -1));
const hingeHeight = deskHeight + macBook.chassis;
const lidHeight =
  (2 * (lidCenter[1] - hingeHeight)) / Math.hypot(lidNormal[0], lidNormal[2]);
export const laptop = screen(lidCenter, macBook.width, lidHeight, macBook.lid);

export function laptopDeck(u: number, v: number, offset = 0): Point3 {
  const hinge = laptop.position(u, 1);
  return plus(
    [hinge[0], hingeHeight + offset, hinge[2]],
    laptop.forward,
    v * macBook.depth
  );
}

export const stand = {
  x: -0.644,
  z: 1.616,
  width: 0.148,
  depth: 0.102,
};

export function standFoot(
  u: number,
  v: number,
  height = deskHeight + 0.009
): Point3 {
  return [
    stand.x + (u - 0.5) * stand.width,
    height,
    stand.z + (v - 0.5) * stand.depth,
  ];
}

// The long axis is perpendicular to the seated typing direction. Rows
// run away from Nabil, with the space bar nearest his wrists.
export function keyPlane(u: number, v: number, raise = 0): Point3 {
  const x = (u - 0.5) * 0.386;
  const z = (0.5 - v) * 0.212;
  const yaw = 0.396;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [-0.185 + x * c + z * s, deskHeight + raise, 1.37 - x * s + z * c];
}

export const mug = { center: onPlane(439, 951), radius: 0.043 };

export const moon = { x: 1482, y: 274 };
export const ceilingTrim = 63;
export const wallClock = { x: 932, y: 159, radius: 64 };
export const pendant = { x: 1108, y: 109, scale: 0.64 };
export const windowFrame = {
  left: 1116,
  top: 159,
  right: 1962,
  bottom: 633,
  radius: 118,
  trim: 39,
};
export const boardEdge = 801;
