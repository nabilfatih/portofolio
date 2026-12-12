import { art as source } from "#www/src/images";
import type { Plate } from "./layout.ts";

export function find(root: HTMLElement, selector: string): HTMLElement {
  const item = root.querySelector<HTMLElement>(selector);
  if (!item) {
    throw new Error(`Studio element missing: ${selector}`);
  }
  return item;
}

export const paint = (root: HTMLElement, plate: Plate) =>
  find(root, `.p-${plate}`);

/** Keep the complete first frame until the replacement planes can paint
 * together. A failed transfer leaves the portfolio and its links intact. */
export function develop(
  root: HTMLElement,
  signal: AbortSignal,
  ready: () => void
) {
  const viewport = find(root, ".viewport");
  const art = [...viewport.querySelectorAll<HTMLElement>("[data-plate]")];
  const picture = viewport.querySelector(".poster-studio img");
  const frames: HTMLImageElement[] = [];
  let failed = false;
  let completed = 0;
  let index = 0;
  const draw = () => {
    if (signal.aborted || failed) {
      return;
    }
    for (const [i, el] of art.entries()) {
      const image = frames[i];
      if (image) {
        el.style.backgroundImage = `url("${image.src}")`;
      }
    }
    ready();
    viewport.setAttribute("data-developed", "");
  };
  function load() {
    if (signal.aborted || failed) {
      return;
    }
    const i = index++;
    const plate = art[i];
    if (!plate) {
      return;
    }
    const img = new Image();
    frames[i] = img;
    img.decoding = "async";
    img.fetchPriority = "low";
    img.src = source(`${plate.dataset.plate}.webp`);
    img
      .decode()
      .then(() => {
        completed++;
        if (completed === art.length) {
          requestAnimationFrame(draw);
        } else {
          load();
        }
      })
      .catch(() => {
        failed = true;
      });
  }
  function start() {
    for (let i = 0; i < 5; i++) {
      load();
    }
  }
  if (picture instanceof HTMLImageElement && !picture.complete) {
    picture.addEventListener("load", start, { signal, once: true });
    picture.addEventListener("error", start, { signal, once: true });
  } else {
    start();
  }
}
