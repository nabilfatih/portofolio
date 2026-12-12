import { Effect, Schema } from "effect";
import { art as source } from "#www/src/images";
import type { Plate } from "./layout.ts";
import { compactScale, shapes } from "./layout.ts";
import { compactRenderer, surface } from "./raster.ts";

export function find(root: HTMLElement, selector: string): HTMLElement {
  const item = root.querySelector<HTMLElement>(selector);
  if (!item) {
    throw new Error(`Studio element missing: ${selector}`);
  }
  return item;
}

export const paint = (root: HTMLElement, plate: Plate) =>
  find(root, `.p-${plate}`);

class LayerUnavailable extends Schema.TaggedError<LayerUnavailable>()(
  "LayerUnavailable",
  {
    file: Schema.String,
    cause: Schema.Defect(),
  }
) {}

const decode = (file: string) =>
  Effect.tryPromise({
    try: (signal) => {
      const image = new Image();
      image.decoding = "async";
      image.fetchPriority = "low";
      signal.addEventListener("abort", () => image.removeAttribute("src"), {
        once: true,
      });
      image.src = source(file);
      return image.decode().then(() => image);
    },
    catch: (cause) => new LayerUnavailable({ file, cause }),
  });

const nextPaint = Effect.callback<void>((resume) => {
  const id = requestAnimationFrame(() => resume(Effect.void));
  return Effect.sync(() => cancelAnimationFrame(id));
});

function compactDisplay() {
  const device = navigator as Navigator & {
    readonly deviceMemory?: number;
    readonly connection?: { readonly saveData?: boolean };
  };
  return Boolean(
    device.connection?.saveData ||
      (device.deviceMemory ?? 8) <= 4 ||
      matchMedia("(max-width: 860px)").matches
  );
}

/** Load in a bounded Effect scope. Never expose a partly assembled room.
 * An interrupted request keeps the first frame and normal portfolio links. */
export const develop = Effect.fn("scene.develop")(function* (
  root: HTMLElement,
  signal: AbortSignal
) {
  const viewport = find(root, ".viewport");
  const poster = viewport.querySelector<HTMLImageElement>(".poster-studio img");
  if (poster && !poster.complete) {
    yield* Effect.tryPromise(() => poster.decode()).pipe(Effect.ignore);
  }
  const compact = compactDisplay();
  const names = Object.keys(shapes) as Plate[];
  const images = yield* Effect.forEach(
    names,
    (name) => {
      const small = compact && compactScale[name] !== undefined;
      const canonical = `${name}.webp`;
      const file = small ? `${name}-lite.webp` : canonical;
      return decode(file).pipe(
        Effect.catchTag("LayerUnavailable", () => decode(canonical)),
        Effect.map((image) => ({ name, image }))
      );
    },
    { concurrency: 10 }
  );
  yield* nextPaint;
  const combined =
    compact &&
    compactRenderer() &&
    surface(
      viewport,
      new Map(images.map(({ name, image }) => [name, image])),
      signal
    );
  if (!combined) {
    for (const { name, image } of images) {
      paint(viewport, name).style.backgroundImage = `url("${image.src}")`;
    }
  }
  viewport.dataset.developed = compact ? "compact" : "full";
});
