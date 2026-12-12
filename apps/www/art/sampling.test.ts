import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import sharp from "sharp";
import { faceColumns, faceRows } from "#www/src/state";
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
