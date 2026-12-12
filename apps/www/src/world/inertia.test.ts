import { describe, expect, it } from "@effect/vitest";
import { home } from "./camera.ts";
import { contact, followAxis, glide, underFingers } from "./inertia.ts";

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
