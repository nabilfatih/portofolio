import { describe, expect, it } from "@effect/vitest";
import { books } from "#www/src/content/books";
import { Routes } from "#www/src/routes";
import { initial } from "#www/src/state";
import {
  contain,
  depth,
  home,
  pageCamera,
  scan,
  stops,
  travel,
  views,
  weatherCamera,
} from "./camera.ts";
import { pendant } from "./geometry.ts";
import type { Bounds } from "./layout.ts";
import {
  boardBox,
  bookAt,
  pinboard,
  printAt,
  prints,
  shelf,
  shelfBox,
} from "./objects.ts";
import { poseAt } from "./pose.ts";
import { sleepingCamera } from "./rest.ts";
import { targets } from "./targets.ts";
import { goldenHour } from "./weather.ts";

const viewports = [
  [320, 568],
  [360, 800],
  [390, 844],
  [412, 915],
  [768, 1024],
  [812, 375],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1080],
] as const;

function cameraScale(width: number, height: number) {
  const scene =
    width / height <= 0.75
      ? height * 1.9
      : Math.max(
          width * 1.05,
          height * 1.91,
          Math.min(width * 1.22, height * 2.222_22)
        );
  return scene / 2400;
}

describe("camera bounds", () => {
  it("ties the deep links to the objects in the room", () => {
    expect(pageCamera("Project")).toBe(views.display);
    expect(pageCamera("Contact")).toBe(views.letter);
    expect(pageCamera("Story")).toBe(views.board);
    expect(pageCamera("Books")).toBe(views.books);
    expect(travel(0)).toEqual(home);
    expect(travel(stops)).toEqual(home);
    expect(travel(stops + 1)).toEqual(home);
  });
  it.each(viewports)("keeps the edges covered at %i by %i", (w, h) => {
    const scale = cameraScale(w, h);
    for (const zoom of [-1, 1, 1.3, 2, 3.8, 12]) {
      for (const sign of [-1, 1]) {
        const view = contain(
          { x: 1e5 * sign, y: 1e5 * sign, zoom },
          w,
          h,
          scale
        );
        expect(
          Math.abs(view.x - 960) + w / (2 * view.zoom * scale)
        ).toBeLessThan(1180);
        expect(
          Math.abs(view.y - 540) + h / (2 * view.zoom * scale)
        ).toBeLessThan(650);
      }
    }
  });
  it.each(viewports)("frames all seven books at %i by %i", (w, h) => {
    const base = cameraScale(w, h);
    const v = contain(travel(4, w / base), w, h, base);
    const left = shelf.left + (v.x - home.x) * depth.architecture;
    const pixels = v.zoom * base;
    expect(w / 2 + (left - v.x) * pixels).toBeGreaterThan(1);
    expect(
      w / 2 + (left + books.length * shelf.spacing - v.x) * pixels
    ).toBeLessThan(w - 1);
  });
  it("keeps the continuous tour gentle even between the two opposite walls", () => {
    const w = 1512;
    const h = 934;
    const base = cameraScale(w, h);
    const first = scan(0, 100, w, h, base);
    expect(first.view.zoom).toBeGreaterThan(1);
    expect(first.view.zoom).toBeLessThan(1.015);
    let sample = { position: 0, view: home };
    let peak = 0;
    for (let frame = 0; frame < 1200 && sample.position < stops; frame += 1) {
      const { view } = sample;
      sample = scan(sample.position, 20, w, h, base);
      const next = sample.view;
      const shift =
        Math.hypot(view.x - next.x, view.y - next.y) * next.zoom * base;
      const zoom = (Math.abs(next.zoom / view.zoom - 1) * Math.hypot(w, h)) / 2;
      peak = Math.max(peak, shift + zoom);
      expect(next.zoom).toBeLessThanOrEqual(1.26);
    }
    expect(sample.position).toBe(stops);
    expect(peak).toBeLessThan(16);
  });

  it("moves the sun above the time controls on mobile", () => {
    const before = weatherCamera(375, 812, { ...goldenHour, minute: 720 });
    const after = weatherCamera(375, 812, goldenHour);
    expect(before.y).toBeLessThan(after.y);
    expect(after.zoom).toBeLessThan(views.window.zoom);
  });
});

describe("nap and return", () => {
  it.each(viewports)(
    "keeps a steady horizon in both directions at %i by %i",
    (w, h) => {
      const span = w / cameraScale(w, h);
      const last = sleepingCamera(1, span);
      let previous = home;
      for (let index = 0; index <= 300; index += 1) {
        const t = index / 300;
        const v = sleepingCamera(t, span);
        const reverse = sleepingCamera(t, span, last, 1, false);
        expect(v.x).toBeGreaterThanOrEqual(previous.x);
        expect(v.y).toBeGreaterThanOrEqual(previous.y);
        expect(v.zoom).toBeGreaterThanOrEqual(previous.zoom);
        expect(v.y - home.y).toBeLessThanOrEqual(32);
        expect(v.zoom).toBeLessThanOrEqual(1.13);
        expect(reverse.x).toBeCloseTo(v.x, 6);
        expect(reverse.y).toBeCloseTo(v.y, 6);
        expect(reverse.zoom).toBeCloseTo(v.zoom, 6);
        previous = v;
      }
    }
  );
  it("plants alternating legs and pushes from the pillow on the return", () => {
    const first = poseAt(0.222 + 0.395 * 0.25);
    const second = poseAt(0.222 + 0.395 * 0.5);
    expect(first.nearKnee).toBeGreaterThan(20);
    expect(first.nearThigh).toBeLessThan(-10);
    expect(first.farKnee).toBe(0);
    expect(second.farKnee).toBeGreaterThan(20);
    expect(second.farThigh).toBeLessThan(-10);
    expect(second.nearKnee).toBe(0);
    const backwards = poseAt(0.222 + 0.395 * 0.25, -1);
    expect(backwards.nearKnee).toBeLessThan(-20);
    expect(backwards.nearThigh).toBeGreaterThan(10);
    // Head and chest rise sooner on waking. The two paths meet at both
    // endpoints, including after any number of changes of direction.
    expect(poseAt(0.88, -1).y).toBeLessThan(poseAt(0.88, 1).y - 18);
    for (const endpoint of [0, 1]) {
      const wake = poseAt(endpoint, -1);
      const sleep = poseAt(endpoint, 1);
      expect(wake.x).toBeCloseTo(sleep.x, 6);
      expect(wake.y).toBeCloseTo(sleep.y, 6);
      expect(wake.tilt).toBeCloseTo(sleep.tilt, 6);
    }
  });

  it.each([-1, 0, 1])(
    "keeps the head below the lamp with direction %i",
    (direction) => {
      for (let frame = 0; frame <= 320; frame += 1) {
        const { x, y, size } = poseAt(frame / 320, direction);
        const horizontal = Math.abs(x - pendant.x);
        if (horizontal < 126 * pendant.scale + 143 * size) {
          expect(y - 164 * size).toBeGreaterThan(
            pendant.y + 90 * pendant.scale + 18
          );
        }
      }
    }
  );
  it("turns the feet onto the mattress without crossing the footboard", () => {
    // The leg pivots are 435 units below the face. Both soles are 565
    // units farther along the legs, foreshortened as the knees lift.
    for (let frame = 192; frame <= 320; frame += 1) {
      const p = poseAt(frame / 320);
      const torso = (p.tilt * Math.PI) / 180;
      const legs = ((p.tilt + p.hipAngle) * Math.PI) / 180;
      const shin = 565 * p.legProjection;
      for (const x of [-219, 116]) {
        const left =
          p.x +
          p.size *
            (-435 * Math.sin(torso) +
              x * Math.cos(legs) -
              shin * Math.sin(legs));
        const top =
          p.y +
          p.size *
            (435 * Math.cos(torso) +
              x * Math.sin(legs) +
              shin * Math.cos(legs));
        expect(left).toBeGreaterThan(1270);
        if (frame >= 260) {
          expect(top).toBeGreaterThan(628);
          expect(top).toBeLessThan(830);
        }
      }
    }
  });
  it("brings the cheek to the pillow with a small compression and rebound", () => {
    const landing = poseAt(0.958);
    const rest = poseAt(1);
    expect(poseAt(0)).toMatchObject({ x: 946, y: 420, size: 1, tilt: 0 });
    expect(landing.y).toBeGreaterThan(rest.y);
    expect(rest.y + rest.size * 88).toBeCloseTo(680, 0);
    expect(rest.x).toBeGreaterThan(1700);
    expect(rest.x + rest.size * 157).toBeLessThan(1865);
    expect(rest.settle).toBe(1);
  });
  it.each(viewports)(
    "keeps the face in the frame going to bed and back at %i by %i",
    (w, h) => {
      const base = cameraScale(w, h);
      const span = w / base;
      let closest = Number.POSITIVE_INFINITY;
      for (let index = 0; index <= 640; index += 1) {
        const t = 1 - Math.abs(320 - index) / 320;
        const direction = index < 320 ? 1 : -1;
        const pose = poseAt(t, direction);
        const c = contain(sleepingCamera(t, span), w, h, base);
        const scale = c.zoom * base;
        const right =
          w / 2 - (Math.abs(c.x - pose.x) + pose.size * 139) * scale;
        const top = h / 2 - (c.y - pose.y + pose.size * 151) * scale;
        closest = Math.min(closest, right, top);
      }
      expect(closest).toBeGreaterThan(0);
    }
  );
});

function overlap([x, y, w, h]: Bounds, [u, v, a, b]: Bounds) {
  return x < u + a && x + w > u && y < v + b && y + h > v;
}

describe("room objects", () => {
  it("does not put two click targets on the same spot", () => {
    const points = targets(initial(Routes.Studio()));
    for (const a of points) {
      for (const b of points) {
        if (a.id < b.id) {
          expect(overlap(a.box, b.box), `${a.id} with ${b.id}`).toBe(false);
        }
      }
    }
  });
  it("selects the exact spine including the books at each end", () => {
    for (const [index] of books.entries()) {
      const x =
        (shelf.left + shelf.spacing * (index + 0.5) - shelfBox[0]) /
        shelfBox[2];
      expect(bookAt(x, 0.5)).toBe(index);
    }
    expect(bookAt(0.5, 0)).toBeUndefined();
  });
  it("selects the matching chapter from every rotated print", () => {
    for (const [x, y, angle, index] of prints) {
      const theta = (angle * Math.PI) / 180;
      const left = pinboard.x + pinboard.scale * (x - 49 * Math.sin(theta));
      const top = pinboard.y + pinboard.scale * (y + 49 * Math.cos(theta));
      expect(
        printAt(
          (left - boardBox[0]) / boardBox[2],
          (top - boardBox[1]) / boardBox[3]
        )
      ).toBe(index);
    }
    expect(printAt(0.93, 0.82)).toBeUndefined();
  });
});
