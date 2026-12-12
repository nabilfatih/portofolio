import type { Draw, Size } from "./brush.ts";
import { brush } from "./brush.ts";
import type { Plate } from "./layout.ts";

type Context = CanvasRenderingContext2D;

export function compactRenderer() {
  const device = navigator as Navigator & { readonly deviceMemory?: number };
  const memory = device.deviceMemory ?? 8;
  return memory <= 2 || (memory <= 4 && device.hardwareConcurrency <= 4);
}

const number = Number.parseFloat;
const length = (value: string, span: number) =>
  number(value) * (value.endsWith("%") ? span / 100 : 1);

function pair(value: string) {
  const [x = "0", y = "0"] = value.split(" ");
  return [x, y] as const;
}

interface Box extends Size {
  readonly ox: number;
  readonly oy: number;
  readonly x: number;
  readonly y: number;
}

// The same articulated rig drives both renderers. Only the local transform
// and opacity can change per frame. Measure the layout once per resize.
function measure(style: CSSStyleDeclaration): Box {
  const [x, y] = pair(style.transformOrigin);
  return {
    x: number(style.left) || 0,
    y: number(style.top) || 0,
    w: number(style.width),
    h: number(style.height),
    ox: number(x),
    oy: number(y),
  };
}

function transform(ctx: Context, s: CSSStyleDeclaration, b: Box) {
  if (s.translate && s.translate !== "none") {
    const [x, y] = pair(s.translate);
    ctx.translate(length(x, b.w), length(y, b.h));
  }
  ctx.translate(b.x + b.ox, b.y + b.oy);
  if (s.rotate && s.rotate !== "none") {
    ctx.rotate((number(s.rotate) * Math.PI) / 180);
  }
  if (s.scale && s.scale !== "none") {
    const [x, y] = s.scale.split(" ").map(number);
    ctx.scale(x ?? 1, y ?? x ?? 1);
  }
  if (s.transform !== "none") {
    const m = new DOMMatrixReadOnly(s.transform);
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  }
  ctx.translate(-b.ox, -b.oy);
}

type Images = ReadonlyMap<Plate, HTMLImageElement>;

function piece(node: Element, images: Images) {
  const s = getComputedStyle(node);
  const b = measure(s);
  const source = node.getAttribute("data-plate") as Plate | null;
  const paint = brush(node, s, b, source ? images.get(source) : undefined);
  const children: Piece[] = paint
    ? []
    : [...node.children].map((child) => piece(child, images));
  const order = number(s.zIndex) || 0;
  const sort = (left: Piece, right: Piece) => left.order - right.order;
  children.sort(sort);
  // Only the sleeves change stacking level when the wrists clear the desk.
  const sleeves = node.classList.contains("rig")
    ? children.find((child) => child.sleeves)
    : undefined;
  const draw: Draw = (ctx) => {
    const alpha = Number(s.opacity);
    if (!alpha) {
      return;
    }
    ctx.save();
    ctx.globalAlpha *= alpha;
    transform(ctx, s, b);
    paint?.(ctx);
    if (sleeves) {
      const layer = number(sleeves.style.zIndex);
      if (layer !== sleeves.order) {
        sleeves.order = layer;
        children.sort(sort);
      }
    }
    for (const child of children) {
      child.draw(ctx);
    }
    ctx.restore();
  };
  return { draw, order, style: s, sleeves: node.classList.contains("sleeves") };
}

interface Piece {
  readonly draw: Draw;
  order: number;
  readonly sleeves: boolean;
  readonly style: CSSStyleDeclaration;
}

export function surface(
  viewport: HTMLElement,
  images: Images,
  signal: AbortSignal
) {
  const screen = viewport.querySelector<HTMLCanvasElement>(".surface");
  const world = viewport.querySelector<HTMLElement>(".world");
  const lens = viewport.querySelector<HTMLElement>(".lens");
  const planes = viewport.querySelector<HTMLElement>(".planes");
  // The scene only writes to the final surface. Leave acceleration available
  // here even on phones where the small tint masks use a software context.
  const ctx = screen?.getContext("2d", { alpha: false });
  const root = viewport.closest("main");
  if (!(ctx && screen && world && lens && planes && root)) {
    return false;
  }
  let frame = 0;
  let content: Piece[] = [];
  let width = 0;
  let height = 0;
  let ratio = 1;
  let changed = true;
  // Two samples per CSS pixel keep small type legible while the area cap
  // bounds the cost on tablets. Fall back only after repeated frame drops.
  let budget = 2;
  let previous = 0;
  let slowFrames = 0;
  let activeUntil = 0;
  const setup = () => {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    ratio = Math.min(
      devicePixelRatio,
      budget,
      Math.sqrt((budget > 1 ? 1_350_000 : 710_000) / (width * height))
    );
    screen.width = Math.round(width * ratio);
    screen.height = Math.round(height * ratio);
    content = [...planes.children].map((node) => piece(node, images));
    changed = false;
  };
  const movement = getComputedStyle(lens);
  const draw = (time: number) => {
    frame = 0;
    if (document.hidden) {
      return;
    }
    if (
      budget > 1 &&
      previous &&
      time - previous > 25 &&
      time - previous < 160
    ) {
      slowFrames += 1;
      if (slowFrames >= 4) {
        budget = 1;
        changed = true;
      }
    } else {
      slowFrames = Math.max(0, slowFrames - 0.18);
    }
    previous = time;
    if (changed) {
      setup();
    }
    const m = new DOMMatrixReadOnly(movement.transform);
    ctx.setTransform(
      ratio,
      0,
      0,
      ratio,
      width * ratio * 0.5,
      height * ratio * 0.5
    );
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    ctx.translate(-world.offsetWidth * 0.5, -world.offsetHeight * 0.5);
    for (const child of content) {
      child.draw(ctx);
    }
    if (!root.hasAttribute("data-still") || time < activeUntil) {
      frame = requestAnimationFrame(draw);
    }
  };
  function invalidate() {
    activeUntil = performance.now() + 720;
    if (!(frame || document.hidden)) {
      frame = requestAnimationFrame(draw);
    }
  }
  const observer = new ResizeObserver(() => {
    changed = true;
    invalidate();
  });
  observer.observe(world);
  observer.observe(viewport);
  const redraw = new MutationObserver(invalidate);
  const toggle = () => {
    redraw.disconnect();
    if (root.hasAttribute("data-still")) {
      redraw.observe(lens, {
        subtree: true,
        attributes: true,
        attributeFilter: ["style", "transform"],
      });
    }
    invalidate();
  };
  const activity = new MutationObserver(toggle);
  activity.observe(root, { attributes: true, attributeFilter: ["data-still"] });
  document.addEventListener("visibilitychange", invalidate, { signal });
  draw(performance.now());
  viewport.setAttribute("data-raster", "");
  for (const layer of planes.querySelectorAll<HTMLElement>("[data-plate]")) {
    layer.style.removeProperty("background-image");
  }
  toggle();
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      activity.disconnect();
      redraw.disconnect();
      cancelAnimationFrame(frame);
    },
    { once: true }
  );
  return true;
}
