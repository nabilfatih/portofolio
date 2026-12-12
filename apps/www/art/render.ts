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
import { symbols } from "./icons.ts";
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

const save = (name: string, pixels: Sharp, quality = 82) =>
  encode(name, () =>
    pixels
      .webp({ quality, effort: 5, alphaQuality: 85, smartSubsample: true })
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
  if (name !== "features") {
    yield* save(
      name,
      sharp(bitmap).resize(Math.round(w * scale), Math.round(h * scale))
    );
  }
  const compact = compactScale[name];
  if (compact) {
    yield* save(
      `${name}-lite`,
      sharp(bitmap).resize(Math.round(w * compact), Math.round(h * compact)),
      74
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
    yield* save(`work-${id}`, image([0, 0, 400, 245], draw(), 2.4), 87);
  }
  for (const m of milestones) {
    yield* save(
      `story-${m.key}`,
      image([0, 0, 200, 136], postcard(m.key), 2.6),
      92
    );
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
    ),
    77
  );
  const icon =
    rect(0, 0, 400, 400, "#ffbf6a", 90) +
    move(-740, -192, portrait()) +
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
  const texture = Buffer.alloc(144 * 144);
  for (let i = 0; i < texture.length; i += 1) {
    texture[i] = Math.round(255 * pick());
  }
  yield* save(
    "paper",
    sharp(texture, { raw: { width: 144, height: 144, channels: 1 } }),
    74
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
        background: front ? "#00000000" : "#271827",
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
  return data;
});

const firstFrame = Effect.fn("art.firstFrame")(function* (frames: Frame[]) {
  const [x, y] = world;
  const hands = yield* encode("time", () =>
    image(shapes.clock, handsAt(1050)).png().toBuffer()
  );
  const near: OverlayOptions[] = [];
  const far: OverlayOptions[] = [];
  let desk = false;
  for (const { name, layer } of frames) {
    if (name === "seat") {
      desk = true;
    }
    if (!desk || name === "duvet" || name === "rays") {
      far.push(layer);
    } else {
      near.push(layer);
    }
    if (name === "rays") {
      near.push({ ...layer, blend: "atop" });
    }
  }
  far.push({
    input: hands,
    left: shapes.clock[0] - x,
    top: shapes.clock[1] - y,
  });
  const back = yield* plane("horizon", far);
  const front = yield* plane("studio", near);
  const data = yield* encode("studio", () =>
    sharp(back)
      .composite([{ input: front }])
      .png()
      .toBuffer()
  );
  yield* save("overview", sharp(data).resize(536), 48);
  yield* encode("share", () =>
    sharp(data)
      .extract({ left: -x, top: 36 - y, width: 1920, height: 1008 })
      .resize(1200, 630)
      .jpeg({ quality: 90, mozjpeg: true })
      .toFile("generated/art/studio.jpg")
  );
});

export const render = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.remove("generated/art", { recursive: true, force: true });
  yield* fs.makeDirectory("generated/art", { recursive: true });
  yield* fs.writeFileString("generated/art/icons.svg", symbols());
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
  const count =
    items.length +
    Object.keys(compactScale).length +
    Object.keys(posters).length +
    books.length +
    milestones.length +
    14;
  if (files.length !== count) {
    return yield* new ArtError({
      plate: "inventory",
      cause: new Error(
        `Expected ${count} art files, found ${files.length}. Check for duplicate names.`
      ),
    });
  }
  yield* Effect.logInfo(
    `Rendered ${items.length} illustrated layers and the studio’s first frame.`
  );
});
