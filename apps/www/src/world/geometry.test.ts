import { describe, expect, it } from "@effect/vitest";
import type { Point, Point3 } from "./geometry.ts";
import {
  boardEdge,
  ceilingTrim,
  deskHeight,
  display,
  dot3,
  eyes,
  keyPlane,
  laptop,
  laptopDeck,
  macBook,
  mug,
  onPlane,
  plus,
  project,
  standFoot,
  wallClock,
  windowFrame,
} from "./geometry.ts";

const corners: readonly Point[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const pointOnDesk = ([x, , z]: Point3): Point => [x, z];
const footprint = (surface: (u: number, v: number) => Point3) =>
  corners.map(([u, v]) => pointOnDesk(surface(u, v)));

function axes(points: readonly Point[]) {
  return points.map(([x, z], i): Point => {
    const [u, v] = points[(i + 1) % points.length] ?? [x, z];
    const length = Math.hypot(u - x, v - z);
    return [(v - z) / length, (x - u) / length];
  });
}

// The separating axis must exist in desk space. Near objects can obscure
// parts of distant ones in the camera without occupying the same space.
function clearance(left: Point[], right: Point[]) {
  const tests = [...axes(left), ...axes(right)].map(([a, b]) => {
    const distance = ([x, z]: Point) => a * x + b * z;
    const A = left.map(distance);
    const B = right.map(distance);
    return Math.max(
      Math.min(...A) - Math.max(...B),
      Math.min(...B) - Math.max(...A)
    );
  });
  return Math.max(...tests);
}

describe("workstation sight lines", () => {
  it.each([display, laptop])(
    "aims a screen at the seated engineer",
    (panel) => {
      const sight = plus(eyes, panel.center, -1);
      expect(dot3(sight, panel.normal)).toBeCloseTo(Math.hypot(...sight), 9);
      expect(dot3(panel.up, panel.normal)).toBeCloseTo(0, 9);
      expect(dot3(panel.across, panel.up)).toBeCloseTo(0, 9);
      expect(dot3(panel.normal, panel.center)).toBeGreaterThan(0);
      for (const [u, v] of corners) {
        expect(panel.position(u, v)[1]).toBeGreaterThan(deskHeight);
      }
    }
  );

  it("keeps the laptop in view from both eyes, including the corners and bevel", () => {
    for (const offset of [-0.032, 0.032]) {
      const viewer = plus(eyes, [offset, 0, 0]);
      for (const [u, v] of [...corners, [0.5, 0.5] as const]) {
        const direction = plus(laptop.position(u, v), viewer, -1);
        for (const depth of [0, -display.thickness]) {
          const plane = display.position(0.5, 0.5, depth);
          const along =
            dot3(plus(plane, viewer, -1), display.normal) /
            dot3(direction, display.normal);
          expect(along).toBeGreaterThan(0);
          expect(along).toBeLessThan(1);
          const intersection = plus(plus(viewer, direction, along), plane, -1);
          const gap = dot3(intersection, display.across) - display.width / 2;
          expect(gap).toBeGreaterThan(0.017);
        }
      }
    }
  });

  it("anchors the hinge and preserves the 14-inch MacBook Pro dimensions", () => {
    const corner = laptopDeck(0, 0);
    expect(Math.hypot(...plus(laptopDeck(1, 0), corner, -1))).toBeCloseTo(
      0.3126,
      8
    );
    expect(Math.hypot(...plus(laptopDeck(0, 1), corner, -1))).toBeCloseTo(
      0.2212,
      8
    );
    expect(laptop.thickness + macBook.chassis).toBeCloseTo(0.0155, 8);
    expect(laptop.height).toBeLessThan(macBook.depth);
    expect(laptop.height).toBeGreaterThan(macBook.depth - 0.01);
    for (const u of [0, 0.5, 1]) {
      expect(laptop.position(u, 1)).toEqual(laptopDeck(u, 0));
      expect(laptopDeck(u, 1, -macBook.chassis)[1]).toBeCloseTo(deskHeight);
    }
  });

  it("puts the space bar toward Nabil and the numbers on the far edge", () => {
    const towardUser = plus(eyes, keyPlane(0.5, 0.5), -1);
    const toWrist = plus(keyPlane(0.5, 0), keyPlane(0.5, 1), -1);
    expect(dot3(towardUser, toWrist)).toBeGreaterThan(0.14);
  });
});

describe("contact and spacing", () => {
  it("keeps the board, clock and window apart", () => {
    expect(wallClock.x - wallClock.radius - boardEdge).toBeGreaterThan(28);
    expect(windowFrame.left - wallClock.x - wallClock.radius).toBeGreaterThan(
      72
    );
    expect(windowFrame.top - ceilingTrim).toBeGreaterThan(82);
    expect(wallClock.y - wallClock.radius - ceilingTrim).toBeGreaterThan(24);
  });
  it("maps projected contact points back to the desk", () => {
    for (const p of [keyPlane(0, 0), standFoot(1, 1, deskHeight), mug.center]) {
      const world = onPlane(...project(p));
      expect(world[0]).toBeCloseTo(p[0], 8);
      expect(world[2]).toBeCloseTo(p[2], 8);
    }
  });
  it("separates the real footprints of objects, including the saucer", () => {
    const items = {
      deck: footprint(laptopDeck),
      base: footprint(standFoot),
      keys: footprint(keyPlane),
      mug: Array.from(
        { length: 32 },
        (_, i): Point => [
          mug.center[0] + mug.radius * Math.cos((i * Math.PI) / 16),
          mug.center[2] + mug.radius * Math.sin((i * Math.PI) / 16),
        ]
      ),
      letter: footprint((u, v) =>
        onPlane(
          957 + 0.88 * 172 * u + 0.58 * 111 * v,
          863 - 0.05 * 172 * u + 0.69 * 111 * v
        )
      ),
      notebook: footprint((u, v) =>
        onPlane(
          38 + 0.94 * (520 + 0.94 * (380 * u - 13) + 0.62 * (201 * v - 6)),
          54 + 0.94 * (915 - 0.136 * (380 * u - 13) + 0.58 * (201 * v - 6))
        )
      ),
      paws: footprint((u, v) => onPlane(1225 + 202 * u, 888 + 47 * v)),
      microphone: footprint((u, v) => onPlane(576 + 37 * u, 674 + 7 * v)),
    };
    for (const [name, left] of Object.entries(items)) {
      for (const [other, right] of Object.entries(items)) {
        if (name < other) {
          expect(
            clearance(left, right),
            `${name} against ${other}`
          ).toBeGreaterThan(0.008);
        }
      }
    }
  });
});
