import { Data, Effect } from "effect";
import { art as source } from "#www/src/images";
import type { Frame } from "./frames.ts";
import type { Plate } from "./layout.ts";
import { shapes } from "./layout.ts";
import { compactRenderer, slowVectorPaint, surface } from "./raster.ts";

export function find(root: HTMLElement, selector: string): HTMLElement {
  const item = root.querySelector<HTMLElement>(selector);
  if (!item) {
    throw new Error(`Studio element missing: ${selector}`);
  }
  return item;
}

export const paint = (root: HTMLElement, plate: Plate) =>
  find(root, `.p-${plate}`);

class LayerUnavailable extends Data.TaggedError("LayerUnavailable")<{
  readonly file: string;
  readonly cause: unknown;
}> {}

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

const nextPaint = Effect.callback<number>((resume) => {
  const id = requestAnimationFrame((time) => resume(Effect.succeed(time)));
  return Effect.sync(() => cancelAnimationFrame(id));
});

const firstMove = (root: HTMLElement) =>
  Effect.callback<void>((resume) => {
    const observer = new MutationObserver(() => resume(Effect.void));
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-moved"],
    });
    return Effect.sync(() => observer.disconnect());
  });

// Ignore single stalls, hidden tabs and intentionally paused scenes.
const slowFrames = Effect.fnUntraced(function* (
  root: HTMLElement,
  limit: number
) {
  let previous = yield* nextPaint;
  let late = 0;
  for (let frame = 0; frame < 18; frame += 1) {
    const now = yield* nextPaint;
    if (document.hidden || root.hasAttribute("data-still")) {
      return false;
    }
    if (now - previous > limit) {
      late += 1;
      if (late === 4) {
        return true;
      }
    }
    previous = now;
  }
  return false;
});

// Software compositors may cope with idle motion yet stall when the entire
// scene moves. Sample after development and during the first camera move.
const observeFrames = Effect.fnUntraced(function* (root: HTMLElement) {
  if (yield* slowFrames(root, 35)) {
    return true;
  }
  if (!root.hasAttribute("data-moved")) {
    yield* firstMove(root).pipe(Effect.timeoutOption("30 seconds"));
  }
  return root.hasAttribute("data-moved") && (yield* slowFrames(root, 24));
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
  signal: AbortSignal,
  frame: Frame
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
    (name) =>
      decode(`${name}.svg`).pipe(
        Effect.catchTag("LayerUnavailable", () => decode(`${name}.webp`)),
        Effect.map((image) => [name, image] as const)
      ),
    { concurrency: compact ? 6 : 10 }
  );
  // Both renderers share the decoded drawings. A slow compositor can
  // change over after the first camera move without requesting new art.
  const layers = new Map(images);
  const showOriginals = () => {
    for (const [name, image] of images) {
      paint(viewport, name).style.backgroundImage = `url("${image.src}")`;
    }
    viewport.removeAttribute("data-raster");
  };
  const combine = nextPaint.pipe(
    Effect.andThen(
      Effect.callback<boolean>((resume) => {
        // Keep the existing frame visible and interactive until the final
        // canvas is painted. A missing context falls back to the SVG scene.
        const ready = () => resume(Effect.succeed(true));
        if (!surface(viewport, layers, signal, frame, ready, showOriginals)) {
          resume(Effect.succeed(false));
        }
      })
    )
  );
  const software =
    compactRenderer() ||
    (!root.hasAttribute("data-still") &&
      slowVectorPaint(viewport, layers.get("clouds")));
  if (!(software && (yield* combine))) {
    yield* nextPaint;
    showOriginals();
    if (!software) {
      yield* observeFrames(root).pipe(
        Effect.flatMap((slow) => (slow ? combine : Effect.void)),
        Effect.forkScoped
      );
    }
  }
  viewport.dataset.developed = compact ? "compact" : "full";
});
