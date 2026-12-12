import { Effect, FileSystem, Schema } from "effect";
import type { OverlayOptions, Sharp } from "sharp";
import sharp from "sharp";
import { books } from "#www/src/content/books";
import { milestones } from "#www/src/content/story";
import { expressions } from "#www/src/state";
import type { Bounds, Plate } from "#www/src/world/layout";
import { shapes, world } from "#www/src/world/layout";
import { handsAt } from "./board.ts";
import { cover } from "./books.ts";
import { move, random, rect, star, svg } from "./ink.ts";
import { flecks } from "./material.ts";
import { hidden, plates } from "./plates.ts";
import { features, portrait } from "./portrait.ts";
import { postcard } from "./postcards.ts";
import { posters } from "./projects.ts";
import { sampling } from "./sampling.ts";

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

// Keep contours in scene coordinates even when the camera moves well
// beyond the pixel density of the first frame.
const vector = Effect.fn("art.vector")(function* (
  name: string,
  box: Bounds,
  content: string
) {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.writeFileString(`generated/art/${name}.svg`, svg(box, content));
});

const interactive = Effect.fn("art.interactive")(function* (
  name: Plate,
  box: Bounds,
  content: string
) {
  yield* vector(name, box, content);
  const scale = sampling(name, box);
  const pixels = image(box, content, scale);
  if (name === "features") {
    // Chroma subsampling softens lashes and highlights across the pupils.
    yield* encode(name, async () => {
      const sheet = await pixels
        .png({ palette: true, colours: 160 })
        .toBuffer();
      return sharp(sheet)
        .webp({ lossless: true, effort: 5 })
        .toFile("generated/art/features.webp");
    });
    return;
  }
  yield* save(name, pixels, scale > 1.5 ? 90 : 79, scale > 1.5 ? 96 : 84);
});

const drawLayer = Effect.fn("art.layer")(function* (name: Plate) {
  const box = shapes[name];
  const [x, y, w, h] = box;
  const content = plates[name]();
  if (name !== "features") {
    yield* interactive(name, box, content);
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
    image(box, content, 2)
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

// One image keeps the pupils and blink in lockstep. Every cell needs its
// own clip and gradient IDs, since the sheet is a single SVG document.
function expressionsSheet() {
  const [x, y, w, h] = shapes.features;
  const rows = [...expressions.literals, "Blink"] as const;
  const gaze = [-6, -4, -2, 0, 2, 4, 6];
  const cells = rows.flatMap((mood, row) =>
    gaze.map((dx, column) =>
      move(
        column * w - x,
        row * h - y,
        features(mood, dx, mood === "Focus" ? 3 : 0, `cell-${row}-${column}-`)
      )
    )
  );
  return interactive(
    "features",
    [0, 0, w * gaze.length, h * rows.length],
    cells.join("")
  );
}

const details = Effect.fn("art.details")(function* () {
  for (const [id, draw] of Object.entries(posters)) {
    yield* vector(`work-${id}`, [0, 0, 400, 245], draw());
  }
  // All nine prints share a request and appear together on the corkboard.
  const album = milestones
    .map((m, i) => move(i * 200, 0, postcard(m.key)))
    .join("");
  yield* vector("memories", [0, 0, 200 * milestones.length, 136], album);
  for (const book of books) {
    yield* vector(`book-${book.cover}`, [0, 0, 200, 160], cover(book.cover));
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
    ...items.flatMap((name) => [`${name}.svg`, `${name}.webp`]),
    ...Object.keys(posters).map((id) => `work-${id}.svg`),
    ...books.map((book) => `book-${book.cover}.svg`),
    "memories.svg",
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
  const sheets = yield* Effect.forEach(items, drawLayer, { concurrency });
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
