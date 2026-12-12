import { faceColumns, faceRows } from "#www/src/state";
import type { Draw, Size } from "./brush.ts";

interface Texture {
  readonly draw: Draw;
  readonly resize: (size: Size) => void;
}

export interface Focus {
  budget: number;
  deferred: number;
  limit: number;
  reuse: boolean;
  readonly textures: WeakMap<Element, Texture>;
  warmup: Array<() => void> | undefined;
}

const number = Number.parseFloat;
const texturePixels = 1_600_000;
const margin = 160;

// Map the four corners of the screen through the lens, parallax and joints.
// The sum of the two absolute half-extents covers a rotated rectangle.
function visibleArea(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const m = ctx.getTransform().invertSelf();
  const dx = (m.a * ctx.canvas.width) / 2;
  const dy = (m.d * ctx.canvas.height) / 2;
  const skewX = (m.c * ctx.canvas.height) / 2;
  const skewY = (m.b * ctx.canvas.width) / 2;
  const cx = m.e + dx + skewX;
  const cy = m.f + dy + skewY;
  const rx = Math.abs(dx) + Math.abs(skewX);
  const ry = Math.abs(dy) + Math.abs(skewY);
  const x0 = Math.max(0, cx - rx);
  const y0 = Math.max(0, cy - ry);
  const x1 = Math.min(w, cx + rx);
  const y1 = Math.min(h, cy + ry);
  return { x0, y0, x1, y1, m };
}

type Region = ReturnType<typeof visibleArea>;

// Leave room to pan and pinch before the next sample. Small drawings such
// as the eyes and book spines can be kept in full. Bound the SVG paint and
// the cropped texture independently for engines that rasterise before cropping.
function sampleBox(
  { x0, y0, x1, y1 }: Region,
  w: number,
  h: number,
  density: number,
  limit: number
) {
  const target = density * 1.19;
  const desired = Math.min(target, Math.sqrt(limit / (w * h)));
  const full = w * h * desired * desired <= texturePixels;
  // A thin slice of a large drawing leaves room in the same texture.
  // Solve (width + 2p)(height + 2p) for that spare margin, keeping
  // the projected density. A short reversal then needs no new SVG paint.
  const dx = x1 - x0;
  const dy = y1 - y0;
  const side = Math.sqrt(texturePixels) / desired;
  const spare = (Math.hypot(dx - dy, 2 * side) - dx - dy) / 4;
  const pad = Math.max(
    margin / density,
    Math.min((3 * margin) / density, spare)
  );
  const x = full ? 0 : Math.max(0, Math.floor(x0 - pad));
  const y = full ? 0 : Math.max(0, Math.floor(y0 - pad));
  const width = full ? w : Math.min(w, Math.ceil(x1 + pad)) - x;
  const height = full ? h : Math.min(h, Math.ceil(y1 + pad)) - y;
  const sample = Math.min(desired, Math.sqrt(texturePixels / (width * height)));
  return { height, sample, target, width, x, y };
}

function layer() {
  const tile = document.createElement("canvas");
  tile.width = 0;
  return tile;
}

// Paint at the projected density of the drawing. Local crop coordinates
// let breathing and swaying move the ink with the joints.
export function illustration(
  node: Element,
  style: CSSStyleDeclaration,
  box: Size,
  image: HTMLImageElement,
  focus: Focus
): Draw {
  // Native page zoom and mobile toolbar changes reflow the world. The
  // original ink, filter and gaze belong to the plate, independent of
  // the new CSS rectangle. Only a crop depends on local coordinates.
  const texture = focus.textures.get(node);
  if (texture) {
    texture.resize(box);
    return texture.draw;
  }
  let { w, h } = box;
  const soft = node.matches(".p-sky,.p-rays,.p-bulb,.p-room");
  const face = node.classList.contains("p-features");
  const shadow = node.classList.contains("p-shadow");
  const lettering = node.matches(".p-spines,.p-envelope,.p-notes,.p-board");
  const tinted = node.matches(
    ".p-clouds,.p-water,.p-glints,.p-islands,.p-beach,.p-ivy,.p-trail,.p-tendrils,.p-palm,.p-fronds,.p-fan"
  );
  const sw = image.naturalWidth / (face ? faceColumns.length : 1);
  const sh = image.naturalHeight / (face ? faceRows.length : 1);
  const base = layer();
  const detail = layer();
  const ink = base.getContext("2d");
  const lens = detail.getContext("2d");
  let renderedAt = 0;
  let left = 0;
  let top = 0;
  let right = 0;
  let bottom = 0;
  let last = "";
  let sx = 0;
  let sy = 0;

  function foundation() {
    const position = face ? style.backgroundPosition : "";
    const filter = tinted ? style.filter : "none";
    const key = position + filter;
    if (key !== last) {
      last = key;
      if (face) {
        const [x = "0", y = "0"] = position.split(" ");
        sx = sw * Math.round((number(x) * (faceColumns.length - 1)) / 100);
        sy = sh * Math.round((number(y) * (faceRows.length - 1)) / 100);
      }
      const size = node.classList.contains("p-room") ? 1_180_000 : 315_000;
      const scale = lettering
        ? Math.min(2.4, Math.sqrt(620_000 / (sw * sh)))
        : Math.min(1.65, Math.sqrt(size / (sw * sh)));
      base.width = Math.ceil(sw * scale);
      base.height = Math.ceil(sh * scale);
      if (ink) {
        ink.filter = filter;
        ink.drawImage(image, sx, sy, sw, sh, 0, 0, base.width, base.height);
      }
      detail.width = 0;
    }
    return filter;
  }
  function covers({ x0, x1, y0, y1 }: Region) {
    return x0 >= left && x1 <= right && y0 >= top && y1 <= bottom;
  }

  function refine(view: Region, filter: string) {
    if (!lens || soft) {
      return;
    }
    const density = 1 / Math.hypot(view.m.a, view.m.b);
    if (density * w <= base.width * (detail.width ? 0.94 : 1.04)) {
      if (detail.width) {
        detail.width = 0;
      }
      return;
    }
    if (detail.width && covers(view) && density <= renderedAt * 1.06) {
      return;
    }
    const { x, y, width, height, target, sample } = sampleBox(
      view,
      w,
      h,
      density,
      focus.limit
    );
    if (sample * w <= base.width * 1.04) {
      return;
    }
    if (focus.budget <= 0 && !(face || lettering)) {
      focus.deferred += 1;
      return;
    }
    const start = performance.now();
    left = x;
    top = y;
    right = x + width;
    bottom = y + height;
    renderedAt = target;
    detail.width = Math.ceil(width * sample);
    detail.height = Math.ceil(height * sample);
    lens.filter = filter;
    lens.drawImage(
      image,
      sx + (left * sw) / w,
      sy + (top * sh) / h,
      (width * sw) / w,
      (height * sh) / h,
      0,
      0,
      detail.width,
      detail.height
    );
    focus.budget -= performance.now() - start;
  }

  // A fast pan may outrun the crop by a few pixels. Fill just the newly
  // exposed margin until the next sample. Never replace the whole image
  // with a smaller texture, or paint twice through a translucent edge.
  function extend(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.rect(left, top, right - left, bottom - top);
    ctx.clip("evenodd");
    ctx.drawImage(base, 0, 0, w, h);
    ctx.restore();
  }

  const draw: Draw = (ctx) => {
    const view = visibleArea(ctx, w, h);
    if (!(view.x1 > view.x0 && view.y1 > view.y0)) {
      // Retain a nearby crop when it just left the frame. Release it
      // beyond the margin even if the visitor keeps dragging.
      const distance = Math.max(view.x0 - view.x1, view.y0 - view.y1);
      if (
        detail.width &&
        distance > 2 * margin * Math.hypot(view.m.a, view.m.b)
      ) {
        detail.width = 0;
      }
      return;
    }
    // Only queue visible regions. A narrow portrait crop leaves most of
    // the bookcase, bed and desk out of sight until the visitor turns.
    if (focus.warmup) {
      focus.warmup.push(foundation);
      return;
    }
    const filter = foundation();
    if (shadow) {
      ctx.globalCompositeOperation = "multiply";
    }
    if (!ink) {
      ctx.drawImage(image, sx, sy, sw, sh, 0, 0, w, h);
      return;
    }
    refine(view, filter);
    if (detail.width) {
      if (!covers(view)) {
        extend(ctx);
      }
      ctx.drawImage(detail, left, top, right - left, bottom - top);
    } else {
      ctx.drawImage(base, 0, 0, w, h);
    }
  };
  focus.textures.set(node, {
    draw,
    resize(size) {
      if (w === size.w && h === size.h) {
        return;
      }
      ({ w, h } = size);
      if (detail.width) {
        detail.width = 0;
      }
    },
  });
  return draw;
}
