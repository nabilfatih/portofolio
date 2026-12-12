import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import sharp from "sharp";
import { faceColumns, faceRows } from "#www/src/state";
import { windowFrame } from "#www/src/world/geometry";
import { far, near } from "#www/src/world/joints";
import type { Bounds } from "#www/src/world/layout";
import { shapes } from "#www/src/world/layout";
import { favourites } from "./books.ts";
import { svg } from "./ink.ts";
import { plates } from "./plates.ts";
import { features } from "./portrait.ts";
import { sampling } from "./sampling.ts";

// Inspect the ink itself. Drawing into a padded box also detects work that
// would otherwise be silently clipped by an undersized SVG viewBox.
const contour = (box: Bounds, content: string) => {
  const [x, y, w, h] = box;
  const padded = svg([x - 6, y - 6, w + 12, h + 12], content);
  return Effect.promise(() =>
    sharp(Buffer.from(padded))
      .trim({ threshold: 1 })
      .png()
      .toBuffer({ resolveWithObject: true })
  ).pipe(
    Effect.map(({ info }) => {
      const left = -(info.trimOffsetLeft ?? 0);
      const top = -(info.trimOffsetTop ?? 0);
      return Math.min(
        left,
        top,
        w + 12 - left - info.width,
        h + 12 - top - info.height
      );
    })
  );
};

describe("detail at full zoom", () => {
  it.effect(
    "leaves room around the titles and the ends of the book spines",
    () =>
      Effect.gen(function* () {
        expect(
          yield* contour(shapes.spines, favourites())
        ).toBeGreaterThanOrEqual(6);
        expect(sampling("spines", shapes.spines)).toBeGreaterThan(
          sampling("bookcase", shapes.bookcase)
        );
      })
  );

  it.effect("keeps articulated silhouettes inside their drawing bounds", () =>
    Effect.gen(function* () {
      const joints = [
        "portrait",
        "profile",
        "hair",
        "strands",
        "tuft",
        "laptop",
        "envelope",
        "clock",
        "lamp",
        "bulb",
        "curtain",
        "body",
        "cans",
        "nearSleeve",
        "farSleeve",
        "farForearm",
        "forearm",
        "nearHand",
        "farHand",
        "nearPalm",
        "farPalm",
        "restHand",
        "pocket",
        "placket",
        "farLeg",
        "farCalf",
        "nearLeg",
        "nearCalf",
        "palm",
        "fan",
        "fronds",
        "ivy",
        "trail",
        "tendrils",
      ] as const;
      for (const name of joints) {
        const clearance = yield* contour(shapes[name], plates[name]());
        expect(clearance, name).toBeGreaterThanOrEqual(6);
      }
    })
  );

  it.effect("paints solid skin on both sides of each elbow and wrist", () =>
    Effect.gen(function* () {
      // Bones can share a pivot while the actual drawings miss each other.
      // Check the backing, including the two different poses of each hand.
      const contacts = [
        ["farSleeve", far.elbow],
        ["farForearm", far.elbow],
        ["farForearm", far.wrist],
        ["farPalm", far.wrist],
        ["farHand", far.wrist],
        ["nearSleeve", near.elbow],
        ["forearm", near.elbow],
        ["forearm", near.wrist],
        ["nearPalm", near.wrist],
        ["nearHand", near.wrist],
      ] as const;
      for (const [part, joint] of contacts) {
        const [x, y] = shapes[part];
        const core = yield* Effect.promise(() =>
          sharp(Buffer.from(svg(shapes[part], plates[part]())))
            .ensureAlpha()
            .extractChannel("alpha")
            .extract({
              left: joint.x - x - 5,
              top: joint.y - y - 5,
              width: 11,
              height: 11,
            })
            .raw()
            .toBuffer()
        );
        expect(Math.min(...core), part).toBe(255);
      }
    })
  );

  it.effect(
    "keeps the jaw, nose, mouth and eye shapes fixed across gaze columns",
    () =>
      Effect.gen(function* () {
        const render = (x: number) =>
          Effect.promise(() =>
            sharp(Buffer.from(svg(shapes.features, features("Smile", x))))
              .ensureAlpha()
              .extractChannel("alpha")
              .raw()
              .toBuffer()
          );
        const straight = yield* render(0);
        for (const offset of faceColumns) {
          const turned = yield* render(offset);
          // Only subpixel coverage along the two clipped irises may change.
          // Compare every pixel of the nose, brows and mouth exactly.
          const [, , width] = shapes.features;
          const changed = turned.some((alpha, i) => {
            const x = i % width;
            const y = Math.floor(i / width);
            const iris =
              y >= 43 &&
              y <= 60 &&
              ((x >= 12 && x <= 47) || (x >= 71 && x <= 114));
            return Math.abs(alpha - (straight[i] ?? 0)) > (iris ? 40 : 0);
          });
          expect(changed, String(offset)).toBe(false);
        }
      })
  );

  it.effect("cuts one clear window through a solid wall", () =>
    Effect.gen(function* () {
      const room = plates.room();
      // Android WebView can drop a masked group despite a successful decode.
      expect(room).not.toContain("<mask");
      const [x, y, width, height] = shapes.room;
      const alpha = yield* Effect.promise(() =>
        sharp(Buffer.from(svg(shapes.room, room)))
          .ensureAlpha()
          .extractChannel("alpha")
          .raw()
          .toBuffer()
      );
      const at = (u: number, v: number) => alpha[(v - y) * width + u - x];
      const { left, right, top, trim } = windowFrame;
      for (let u = x + 20; u < x + width - 18; u += 19) {
        for (let v = y + 20; v < y + height - 19; v += 17) {
          if (
            u < left + trim ||
            u >= right - trim ||
            v < top + trim ||
            v >= windowFrame.bottom
          ) {
            expect(at(u, v), `wall at ${u}, ${v}`).toBe(255);
          }
        }
      }
      for (const v of [top + trim + 12, 340, 540, 607]) {
        expect(at(1482, v)).toBe(0);
      }
    })
  );

  it.effect("keeps every gaze and expression inside its atlas cell", () =>
    Effect.gen(function* () {
      for (const pose of faceRows) {
        for (const x of faceColumns) {
          const ink = features(pose, x, pose === "Focus" ? 3 : 0);
          expect(yield* contour(shapes.features, ink)).toBeGreaterThanOrEqual(
            6
          );
        }
      }
    })
  );
});
