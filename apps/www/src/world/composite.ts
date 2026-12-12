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

// Cache a little beyond each screen edge. While a visitor pans, the
// projection translates across that margin without re-rasterising the
// bookcase, computers or lamp masks. Never enlarge a cached frame.
export function stationary(
  draw: Draw,
  focus: Focus,
  revision?: () => string
): Draw {
  let copy: CanvasRenderingContext2D | null = null;
  let previous: string | undefined;
  let left = 0;
  let top = 0;
  let scale = 0;

  return (ctx) => {
    const { width, height } = ctx.canvas;
    if (!focus.reuse || (!revision && width * height > cachePixels)) {
      previous = undefined;
      draw(ctx);
      return;
    }
    copy ??= document.createElement("canvas").getContext("2d");
    if (!copy) {
      draw(ctx);
      return;
    }
    const key = revision?.() ?? "";
    const m = ctx.getTransform();
    const x = Math.round(m.e);
    const y = Math.round(m.f);
    const pad = 128;
    const tile = copy.canvas;
    const resize =
      tile.width !== width + 2 * pad || tile.height !== height + 2 * pad;
    if (
      resize ||
      key !== previous ||
      scale !== m.a ||
      Math.abs(left - x) > pad ||
      Math.abs(top - y) > pad
    ) {
      if (resize) {
        tile.width = width + 2 * pad;
        tile.height = height + 2 * pad;
      } else {
        copy.resetTransform();
        copy.clearRect(0, 0, tile.width, tile.height);
      }
      left = x;
      top = y;
      scale = m.a;
      copy.setTransform(m.a, m.b, m.c, m.d, x + pad, y + pad);
      const waiting = focus.deferred;
      draw(copy);
      // A late texture in this group needs a second pass. Other groups
      // can keep their finished pixels.
      previous = waiting === focus.deferred ? key : undefined;
    }
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(tile, x - left - pad, y - top - pad);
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
