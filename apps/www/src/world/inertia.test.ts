import { describe, expect, it } from "@effect/vitest";
import { home } from "./camera.ts";
import {
  contact,
  followAxis,
  glide,
  projectMotion,
  underFingers,
  wheelInput,
} from "./inertia.ts";

describe("touch movement", () => {
  it("keeps a point under the moving midpoint of a pinch", () => {
    const initial = contact({ x: 58, y: 257 }, { x: 152, y: 485 });
    const end = contact({ x: 86, y: 140 }, { x: 327, y: 669 });
    const view = underFingers(home, initial, end, 390, 844, 0.68);
    const screenX = home.x + (initial.x - 195) / 0.68;
    const screenY = home.y + (initial.y - 422) / 0.68;
    expect((screenX - view.x) * view.zoom * 0.68 + 195).toBeCloseTo(end.x);
    expect((screenY - view.y) * view.zoom * 0.68 + 422).toBeCloseTo(end.y);
  });
  it("tracks the same one-finger distance at every magnification", () => {
    for (const zoom of [1, 1.9, 3.8]) {
      const view = underFingers(
        { ...home, zoom },
        contact({ x: 292, y: 345 }),
        contact({ x: 82, y: 345 }),
        390,
        844,
        0.68
      );
      expect((view.x - home.x) * view.zoom * 0.68).toBeCloseTo(210);
    }
  });
  it("conserves momentum when frames arrive at different rates", () => {
    const at60 = glide(1.7, 1000 / 60);
    const a = glide(1.7, 1000 / 120);
    const b = glide(a.speed, 1000 / 120);
    expect(a.distance + b.distance).toBeCloseTo(at60.distance, 9);
    expect(b.speed).toBeCloseTo(at60.speed, 9);
    const whole = followAxis(900, 1, 1320, 1000 / 60, 0.021);
    const x = followAxis(900, 1, 1320, 1000 / 120, 0.021);
    const y = followAxis(x.value, x.speed, 1320, 1000 / 120, 0.021);
    expect(y.value).toBeCloseTo(whole.value, 9);
    expect(y.speed).toBeCloseTo(whole.speed, 9);
  });
});

describe("wheel input", () => {
  it.each([60, 120, 240])("limits bursts by time at %i Hz", (hz) => {
    const wheel = wheelInput();
    let travel = wheel(100, 0);
    expect(travel).toBe(100);
    for (let frame = 1; frame <= hz; frame += 1) {
      travel += wheel(100, (1000 * frame) / hz);
    }
    expect(travel).toBeCloseTo(1362, 4);
    expect(wheel(-100, 1000)).toBe(-100);
    expect(wheel(0.35, 1220)).toBeCloseTo(0.35);
  });

  it("holds the cursor over one world point during a zoom reversal", () => {
    const pivot = { x: 1137, y: 680, radius: 1 };
    const screen = { x: 1137 - 756, y: 680 - 467 };
    const base = 0.77;
    let view = home;
    let speed = { x: 0, y: 0, zoom: 0 };
    for (const zoom of [1.32, 2.45, 1.49, 3.2, 1]) {
      const target = underFingers(
        home,
        pivot,
        { ...pivot, radius: zoom },
        1512,
        934,
        base
      );
      for (let frame = 0; frame < 12; frame += 1) {
        ({ view, speed } = projectMotion(
          view,
          speed,
          target,
          1000 / 120,
          0.018
        ));
        expect(
          (home.x + screen.x / base - view.x) * view.zoom * base
        ).toBeCloseTo(screen.x, 6);
        expect(
          (home.y + screen.y / base - view.y) * view.zoom * base
        ).toBeCloseTo(screen.y, 6);
      }
    }
  });
});
