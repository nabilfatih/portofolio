import { faceColumns, faceRows } from "#www/src/state";
import type { Draw, Size } from "./brush.ts";

interface Texture {
  readonly draw: Draw;
  readonly resize: (size: Size) => void;
}

export interface Focus {
  budget: number;
  limit: number;
  sharp: boolean;
  stationary: boolean;
  readonly textures: WeakMap<Element, Texture>;
  warmup: Array<() => void> | undefined;
  zoomed: boolean;
}

const number = Number.parseFloat;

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
  return x1 > x0 && y1 > y0 ? { x0, y0, x1, y1, m } : undefined;
}

function layer() {
  const tile = document.createElement("canvas");
  tile.width = 0;
  return tile;
}

// Both the motion preview and the close-up come from the original drawing.
// Crop in local coordinates so breathing and swaying move the ink with the rig.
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

  function preview() {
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
      const scale = Math.min(1.65, Math.sqrt(size / (sw * sh)));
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
  type Region = NonNullable<ReturnType<typeof visibleArea>>;
  function covers({ x0, x1, y0, y1 }: Region) {
    // The padding absorbs head tilt and breeze without another paint.
    return (
      focus.zoomed && x0 >= left && x1 <= right && y0 >= top && y1 <= bottom
    );
  }
  function refine(view: Region, filter: string) {
    // Keep a valid crop until a better one can replace it. A busy frame
    // should never swap a sharp portrait for a preview and back.
    if (detail.width && !covers(view)) {
      detail.width = 0;
    }
    if (!(focus.sharp && lens) || soft || focus.budget <= 0) {
      return;
    }
    const { x0, y0, x1, y1, m } = view;
    const density = 1 / Math.hypot(m.a, m.b);
    if (detail.width && density <= renderedAt * 1.08) {
      return;
    }
    const pad = 76 / density;
    const x = Math.max(0, Math.floor(x0 - pad));
    const y = Math.max(0, Math.floor(y0 - pad));
    const width = Math.min(w, Math.ceil(x1 + pad)) - x;
    const height = Math.min(h, Math.ceil(y1 + pad)) - y;
    // Some canvas engines rasterise the entire SVG before cropping. Limit
    // both surfaces so looking at a leaf cannot allocate a full-size wall.
    const sample = Math.min(
      density,
      Math.sqrt(1_530_000 / (width * height)),
      Math.sqrt(focus.limit / (w * h))
    );
    if (sample * w <= base.width * 1.04) {
      return;
    }
    const start = performance.now();
    left = x;
    top = y;
    right = x + width;
    bottom = y + height;
    renderedAt = density;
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

  const draw: Draw = (ctx) => {
    const view = visibleArea(ctx, w, h);
    if (!view) {
      if (detail.width) {
        detail.width = 0;
      }
      return;
    }
    // Only queue visible regions. A narrow portrait crop leaves most of
    // the bookcase, bed and desk out of sight until the visitor turns.
    if (focus.warmup) {
      focus.warmup.push(preview);
      return;
    }
    const filter = preview();
    if (shadow) {
      ctx.globalCompositeOperation = "multiply";
    }
    if (!ink) {
      ctx.drawImage(image, sx, sy, sw, sh, 0, 0, w, h);
      return;
    }
    refine(view, filter);
    if (detail.width) {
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
