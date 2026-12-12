import type { Draw } from "./brush.ts";
import { windowFrame } from "./geometry.ts";
import { world } from "./layout.ts";
import type { Focus } from "./texture.ts";

// Far layers continue moving behind the wall. Clip their paint to the
// opening in wall coordinates, including its independent parallax offset.
export function outside(node: Element, draw: Draw): Draw {
  const panel = node.parentElement?.querySelector(".architecture");
  if (!panel) {
    return draw;
  }
  const wall = getComputedStyle(panel);
  const scale = Number.parseFloat(wall.width) / world[2];
  const { left, right, top, bottom, trim } = windowFrame;
  const edge = trim - 4;
  const x = (left + edge - world[0]) * scale;
  const y = (top + edge - world[1]) * scale;
  const width = (right - left - 2 * edge) * scale;
  const height = (bottom - top - edge) * scale;
  return (ctx) => {
    const shift = new DOMMatrixReadOnly(
      wall.transform === "none" ? undefined : wall.transform
    );
    const camera = ctx.getTransform();
    const leftEdge = (x + shift.e) * camera.a + camera.e;
    const topEdge = (y + shift.f) * camera.d + camera.f;
    if (
      leftEdge >= ctx.canvas.width ||
      topEdge >= ctx.canvas.height ||
      leftEdge + width * camera.a <= 0 ||
      topEdge + height * camera.d <= 0
    ) {
      return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + shift.e, y + shift.f, width, height);
    ctx.clip();
    draw(ctx);
    ctx.restore();
  };
}

export const cachePixels = 1_500_000;

// On a slow surface, reuse unchanging sets of layers at device resolution.
// A moving camera always paints from the original layers. Limit the extra
// full-screen buffers when zooming on a high-density phone.
export function stationary(
  draw: Draw,
  focus: Focus,
  revision?: () => string
): Draw {
  let copy: CanvasRenderingContext2D | null = null;
  let previous: string | undefined;
  return (ctx) => {
    const { width, height } = ctx.canvas;
    if (!focus.stationary || (!revision && width * height > cachePixels)) {
      previous = undefined;
      draw(ctx);
      return;
    }
    const key = revision?.() ?? "";
    copy ??= document.createElement("canvas").getContext("2d");
    if (!copy) {
      draw(ctx);
      return;
    }
    const resized =
      copy.canvas.width !== width || copy.canvas.height !== height;
    if (key !== previous || resized) {
      if (resized) {
        copy.canvas.width = width;
        copy.canvas.height = height;
      } else {
        copy.resetTransform();
        copy.clearRect(0, 0, width, height);
      }
      copy.setTransform(ctx.getTransform());
      draw(copy);
      // A late texture may still be waiting for its turn to sharpen.
      previous = revision || focus.budget > 0 ? key : undefined;
    }
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(copy.canvas, 0, 0);
    ctx.restore();
  };
}

export function lighting(node: Element, draw: Draw, focus: Focus) {
  const root = node.closest("main");
  const controls = [
    ...node.querySelectorAll(".exposure > *, [data-plate]"),
  ].map((item) => getComputedStyle(item));
  return stationary(
    draw,
    focus,
    () =>
      controls
        .map((s) => s.opacity + s.backgroundColor + s.translate + s.transform)
        .join("|") + root?.dataset.lamp
  );
}
