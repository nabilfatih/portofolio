import { Effect, FileSystem, Schema } from "effect";
import type { OverlayOptions, Sharp } from "sharp";
import sharp from "sharp";
import { books } from "#www/src/content/books";
import { milestones } from "#www/src/content/story";
import { expressions } from "#www/src/state";
import type { Bounds, Plate } from "#www/src/world/layout";
import { compactScale, shapes, world } from "#www/src/world/layout";
import { handsAt } from "./board.ts";
import { cover } from "./books.ts";
import { move, random, rect, star, svg } from "./ink.ts";
import { flecks } from "./material.ts";
import { hidden, plates } from "./plates.ts";
import { features, portrait } from "./portrait.ts";
import { postcard } from "./postcards.ts";
import { posters } from "./projects.ts";

class ArtError extends Schema.TaggedError<ArtError>()("ArtError", {
  plate: Schema.String,
  cause: Schema.Defect(),
}) {}

const encode = <A>(name: string, run: () => Promise<A>) =>
  Effect.tryPromise({
    try: run,
    catch: (cause) => new ArtError({ plate: name, cause }),
  });

const image = (box: Bounds, content: string, scale = 1) =>
  sharp(Buffer.from(svg(box, content, scale)));

const save = (name: string, pixels: Sharp, quality = 82, alphaQuality = 85) =>
  encode(name, () =>
    pixels
      .webp({ quality, effort: 5, alphaQuality, smartSubsample: true })
      .toFile(`generated/art/${name}.webp`)
  );

const sharpPlates = new Set<Plate>([
  "board",
  "bookcase",
  "portrait",
  "hair",
  "strands",
  "tuft",
  "leftEar",
  "rightEar",
  "display",
  "laptop",
  "nearSleeve",
  "farSleeve",
  "farForearm",
  "forearm",
  "nearHand",
  "farHand",
  "catHead",
  "catAwake",
  "clock",
  "notes",
  "envelope",
]);

const raster = Effect.fn("art.raster")(function* (name: Plate) {
  const box = shapes[name];
  const [x, y, w, h] = box;
  const content = plates[name]();
  const resolution = sharpPlates.has(name) ? 1.5 : 1;
  const scale = name === "rays" ? 0.26 : resolution;
  const oversample = scale > 1 ? 2 : 1.5;
  const bitmap = yield* encode(name, () =>
    image(box, content, oversample).png().toBuffer()
  );
  // Light is diffuse. Reserve high quality alpha for contour lines,
  // lettering and articulated joints that people can inspect up close.
  const diffuse = name === "rays" || name === "glints" || name === "sun";
  const alpha = diffuse ? 59 : 85;
  if (name !== "features") {
    yield* save(
      name,
      sharp(bitmap).resize(Math.round(w * scale), Math.round(h * scale)),
      diffuse ? 61 : 82,
      alpha
    );
  }
  const compact = compactScale[name];
  if (compact) {
    yield* save(
      `${name}-lite`,
      sharp(bitmap).resize(Math.round(w * compact), Math.round(h * compact)),
      diffuse ? 57 : 74,
      alpha
    );
  }
  if (hidden.has(name)) {
    return;
  }
  // Foreground foliage extends beyond the frame. Only crop the still,
  // leaving the full silhouette available for the parallax camera.
  const left = Math.max(x - world[0], 0);
  const top = Math.max(y - world[1], 0);
  const cropX = Math.max(world[0] - x, 0);
  const cropY = Math.max(world[1] - y, 0);
  const input = yield* encode(name, () =>
    sharp(bitmap)
      .resize(w, h)
      .extract({
        left: cropX,
        top: cropY,
        width: Math.min(w - cropX, world[2] - left),
        height: Math.min(h - cropY, world[3] - top),
      })
      .png()
      .toBuffer()
  );
  return { name, layer: { input, left, top } satisfies OverlayOptions };
});

const expressionsSheet = Effect.fn("art.expressions")(function* () {
  const [x, y, w, h] = shapes.features;
  const rows = [...expressions.literals, "Blink"] as const;
  const gaze = [-6, -4, -2, 0, 2, 4, 6];
  const parts: OverlayOptions[] = [];
  for (const [row, mood] of rows.entries()) {
    for (const [column, dx] of gaze.entries()) {
      const input = yield* encode(mood, () =>
        image([x, y, w, h], features(mood, dx, mood === "Focus" ? 3 : 0), 2)
          .png()
          .toBuffer()
      );
      parts.push({ input, top: row * h * 2, left: column * w * 2 });
    }
  }
  const create = {
    width: w * 2 * gaze.length,
    height: h * 2 * rows.length,
    channels: 4 as const,
    background: "#00000000",
  };
  const atlas = yield* encode("features", () =>
    sharp({ create })
      .composite(parts)
      .png({ palette: true, colours: 112 })
      .toBuffer()
  );
  yield* encode("features", () =>
    sharp(atlas)
      .webp({ lossless: true, effort: 6 })
      .toFile("generated/art/features.webp")
  );
});

const details = Effect.fn("art.details")(function* () {
  for (const [id, draw] of Object.entries(posters)) {
    const master = image([0, 0, 400, 245], draw(), 2.4);
    yield* save(`work-${id}`, master.clone(), 85);
    yield* save(`detail-${id}`, master.clone().resize(512), 80);
    yield* save(`print-${id}`, master.resize(400, 245), 80);
  }
  for (const m of milestones) {
    const master = image([0, 0, 200, 136], postcard(m.key), 1.65);
    yield* save(`story-${m.key}`, master.clone(), 86);
    yield* save(`card-${m.key}`, master.resize(166), 80);
  }
  for (const b of books) {
    yield* save(
      `book-${b.cover}`,
      image([0, 0, 200, 160], cover(b.cover), 2.5),
      92
    );
  }
  yield* save(
    "cork",
    image(
      [0, 0, 314, 262],
      rect(0, 0, 314, 262, "#ae643f") +
        flecks("grain", 6925, "#472130", "#ffda8f", 1927) +
        rect(0, 0, 314, 262, "url(#grain)")
    ).resize(251),
    61
  );
  const icon =
    rect(0, 0, 400, 400, "#ffbf6a", 90) +
    move(-748, -155, portrait()) +
    star(332, 287, 22, "#fff9d9");
  yield* encode("apple", () =>
    image([0, 0, 400, 400], icon)
      .resize(180, 180)
      .png()
      .toFile("generated/art/apple.png")
  );

  // Static, seamless print grain. A separate small tile avoids baking
  // high-frequency noise into every large compressed colour plane.
  const pick = random(12_495);
  const side = 96;
  const texture = Buffer.alloc(side * side);
  for (let i = 0; i < texture.length; i += 1) {
    texture[i] = Math.round(255 * pick());
  }
  yield* save(
    "paper",
    sharp(texture, { raw: { width: side, height: side, channels: 1 } }),
    42
  );
});

interface Frame {
  readonly layer: OverlayOptions;
  readonly name: Plate;
}

const plane = Effect.fn("art.plane")(function* (
  name: "horizon" | "studio",
  layers: OverlayOptions[]
) {
  const [, , width, height] = world;
  const front = name === "studio";
  const top = front ? 360 : 0;
  const data = yield* encode(name, () =>
    sharp({
      create: {
        width,
        height,
        channels: 4,
        background: "#00000000",
      },
    })
      .composite(layers)
      .png()
      .toBuffer()
  );
  const full = { left: 0, top, width, height: height - top };
  yield* save(name, sharp(data).extract(full).resize(2120), front ? 82 : 75);
  yield* save(
    `${name}-mid`,
    sharp(data).extract(full).resize(1420),
    front ? 76 : 69
  );
  const crop = { ...full, left: 672, width: 1056 };
  const phone = sharp(data)
    .extract(crop)
    .resize(front ? 696 : 550);
  yield* save(`${name}-small`, phone.clone(), front ? 74 : 67);
  yield* encode(name, () =>
    phone
      .avif({ quality: front ? 50 : 43, effort: 5, chromaSubsampling: "4:2:0" })
      .toFile(`generated/art/${name}-small.avif`)
  );
});

const firstFrame = Effect.fn("art.firstFrame")(function* (frames: Frame[]) {
  const [x, y] = world;
  const hands = yield* encode("time", () =>
    image(shapes.clock, handsAt(1050)).png().toBuffer()
  );
  const near: OverlayOptions[] = [];
  const far: OverlayOptions[] = [];
  let desk = false;
  // Leave the dial and sky clear. The very first frame already follows
  // the clock, even while the individual moving pieces are still decoding.
  for (const { name, layer } of frames) {
    if (name === "seat") {
      desk = true;
    }
    if (
      name === "sky" ||
      name === "sun" ||
      name === "glints" ||
      name === "rays"
    ) {
      continue;
    }
    if (!desk || name === "duvet") {
      far.push(layer);
    } else {
      near.push(layer);
    }
  }
  yield* plane("horizon", far);
  yield* plane("studio", near);
  // Link previews have no visitor clock, so keep the sunset edition.
  const data = yield* encode("studio", () =>
    sharp({
      create: {
        width: world[2],
        height: world[3],
        channels: 4,
        background: "#271827",
      },
    })
      .composite([
        ...frames.map((frame) => frame.layer),
        { input: hands, left: shapes.clock[0] - x, top: shapes.clock[1] - y },
      ])
      .png()
      .toBuffer()
  );
  yield* save("overview", sharp(data).resize(536), 48);
  yield* encode("backdrop", () =>
    sharp(data)
      .resize(1030)
      .avif({ quality: 34, effort: 5, chromaSubsampling: "4:2:0" })
      .toFile("generated/art/backdrop.avif")
  );
  yield* encode("share", () =>
    sharp(data)
      .extract({ left: -x, top: 36 - y, width: 1920, height: 1008 })
      .resize(1200, 630)
      .jpeg({ quality: 90, mozjpeg: true })
      .toFile("generated/art/studio.jpg")
  );
});

function inventory(items: readonly Plate[]) {
  return [
    ...items.map((name) => `${name}.webp`),
    ...Object.keys(compactScale).map((name) => `${name}-lite.webp`),
    ...Object.keys(posters).flatMap((name) => [
      `work-${name}.webp`,
      `detail-${name}.webp`,
      `print-${name}.webp`,
    ]),
    ...books.map((book) => `book-${book.cover}.webp`),
    ...milestones.flatMap((moment) => [
      `story-${moment.key}.webp`,
      `card-${moment.key}.webp`,
    ]),
    ...["horizon", "studio"].flatMap((name) => [
      `${name}.webp`,
      `${name}-mid.webp`,
      `${name}-small.webp`,
      `${name}-small.avif`,
    ]),
    "cork.webp",
    "paper.webp",
    "apple.png",
    "studio.jpg",
    "overview.webp",
    "backdrop.avif",
  ];
}

export const render = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.remove("generated/art", { recursive: true, force: true });
  yield* fs.makeDirectory("generated/art", { recursive: true });
  // Rasterising all layers at once can exhaust memory on a small builder.
  const concurrency = Math.min(2, sharp.concurrency());
  sharp.concurrency(concurrency);
  sharp.cache({ memory: 16, files: 0, items: 24 });
  const items = Object.keys(plates) as Plate[];
  const sheets = yield* Effect.forEach(items, raster, { concurrency });
  yield* firstFrame(sheets.filter((sheet) => sheet !== undefined));
  yield* expressionsSheet();
  yield* details();
  const files = yield* fs.readDirectory("generated/art");
  const expected = inventory(items);
  const missing = expected.filter((file) => !files.includes(file));
  const extra = files.filter((file) => !expected.includes(file));
  if (
    missing.length ||
    extra.length ||
    new Set(expected).size !== expected.length
  ) {
    return yield* new ArtError({
      plate: "inventory",
      cause: new Error(
        `Check duplicate drawing names. Missing files: ${missing.join(", ")}. Unexpected files: ${extra.join(", ")}.`
      ),
    });
  }
  yield* Effect.logInfo(
    `Rendered ${items.length} illustrated layers and the studio’s first frame.`
  );
});
