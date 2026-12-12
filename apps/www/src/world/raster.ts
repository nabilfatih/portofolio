import type { Draw, Size } from "./brush.ts";
import { brush } from "./brush.ts";
import { cachePixels, lighting, outside, stationary } from "./composite.ts";
import type { Frame } from "./frames.ts";
import type { Plate } from "./layout.ts";
import type { Focus } from "./texture.ts";

type Context = CanvasRenderingContext2D;

export function compactRenderer() {
  const device = navigator as Navigator & { readonly deviceMemory?: number };
  const memory = device.deviceMemory;
  // A 3x touch screen can composite more than two million pixels before
  // any parallax or zoom. Keep its moving surface bounded on devices
  // without a memory hint. A mouse-driven desktop retains the SVG scene.
  if (memory === undefined) {
    return devicePixelRatio >= 2.5 && matchMedia("(pointer: coarse)").matches;
  }
  return memory <= 2 || (memory <= 4 && device.hardwareConcurrency <= 4);
}

// On a browser without a memory hint, time one small moving layer before
// revealing dozens of them. Spending a quarter of a frame on the clouds
// alone is enough to start with cached layers instead of switching mid-drag.
export function slowVectorPaint(
  viewport: HTMLElement,
  cloud: HTMLImageElement | undefined
) {
  if ("deviceMemory" in navigator || !cloud) {
    return false;
  }
  const screen = viewport.querySelector<HTMLCanvasElement>(".surface");
  const ctx = screen?.getContext("2d", { alpha: false });
  if (!ctx) {
    return false;
  }
  const start = performance.now();
  ctx.drawImage(cloud, 0, 0, 300, 150);
  return performance.now() - start > 4;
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

function piece(node: Element, images: Images, focus: Focus, index = 0) {
  const s = getComputedStyle(node);
  const b = measure(s);
  const source = node.getAttribute("data-plate") as Plate | null;
  const paint = brush(
    node,
    s,
    b,
    source ? images.get(source) : undefined,
    focus
  );
  const children: Piece[] = paint
    ? []
    : [...node.children].map((child, i) => piece(child, images, focus, i));
  const order = number(s.zIndex) || 0;
  // Match CSS paint order even after a sleeve has crossed behind the
  // torso and returned to the same elevation as the headphones.
  const sort = (left: Piece, right: Piece) =>
    left.order - right.order || left.index - right.index;
  children.sort(sort);
  const articulated = node.classList.contains("rig")
    ? children.filter((child) => child.articulated)
    : [];
  const render: Draw = (ctx) => {
    const alpha = Number(s.opacity);
    if (!alpha) {
      return;
    }
    ctx.save();
    ctx.globalAlpha *= alpha;
    transform(ctx, s, b);
    paint?.(ctx);
    let reorder = false;
    for (const joint of articulated) {
      const layer = number(joint.style.zIndex);
      if (layer !== joint.order) {
        joint.order = layer;
        reorder = true;
      }
    }
    if (reorder) {
      children.sort(sort);
    }
    for (const child of children) {
      child.draw(ctx);
    }
    ctx.restore();
  };
  let draw = render;
  if (node.classList.contains("vista")) {
    draw = outside(node, render);
  } else if (node.classList.contains("lighting")) {
    draw = lighting(node, render, focus);
  } else if (node.matches(".fixtures, .equipment")) {
    draw = stationary(render, focus);
  }
  return {
    articulated: node.matches(".sleeves, .collar"),
    draw,
    index,
    order,
    style: s,
  };
}

interface Piece {
  readonly articulated: boolean;
  readonly draw: Draw;
  readonly index: number;
  order: number;
  readonly style: CSSStyleDeclaration;
}

// Assigning either canvas dimension clears its pixels, even if the value
// didn't change. Keep the display allocation fixed for a given viewport.
function fit(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  scale: number
) {
  // Round down to keep both dimensions inside the chosen pixel budget.
  const w = Math.max(1, Math.floor(width * scale));
  const h = Math.max(1, Math.floor(height * scale));
  if (canvas.width !== w) {
    canvas.width = w;
  }
  if (canvas.height !== h) {
    canvas.height = h;
  }
}

export function surface(
  viewport: HTMLElement,
  images: Images,
  signal: AbortSignal,
  frame: Frame,
  onReady: () => void,
  showOriginals: () => void
) {
  const screen = viewport.querySelector<HTMLCanvasElement>(".surface");
  const world = viewport.querySelector<HTMLElement>(".world");
  const lens = viewport.querySelector<HTMLElement>(".lens");
  const planes = viewport.querySelector<HTMLElement>(".planes");
  // Keep the last complete picture behind the moving one. Avoid copying
  // millions of pixels back through the CPU on software compositors.
  const ctx = screen?.getContext("2d", { alpha: false });
  const root = viewport.closest("main");
  if (!(ctx && screen && world && lens && planes && root)) {
    return false;
  }
  let content: Piece[] = [];
  let width = 0;
  let height = 0;
  let worldWidth = 0;
  let worldHeight = 0;
  let changed = true;
  let displayPixels = 2_650_000;
  const preview = viewport
    .querySelector<HTMLCanvasElement>(".transit")
    ?.getContext("2d", { alpha: false });
  let lastView = "";
  let movingUntil = 0;
  let previous = 0;
  const switching = viewport.hasAttribute("data-developed");
  let slowFrames = switching ? 4 : 0;
  let activeUntil = 0;
  function sampleCadence(time: number) {
    const gap = time - previous;
    if (previous && slowFrames < 4) {
      slowFrames =
        gap > 22 && gap < 160 ? slowFrames + 1 : Math.max(0, slowFrames - 0.18);
    }
    previous = time;
  }
  const movement = getComputedStyle(lens);
  const queue: Array<() => void> = [];
  const focus: Focus = {
    sharp: false,
    stationary: false,
    textures: new WeakMap(),
    zoomed: false,
    budget: 0,
    limit: 0,
    warmup: undefined,
  };
  function prepare() {
    const start = performance.now();
    while (queue.length) {
      queue.pop()?.();
      if (performance.now() - start > 6) {
        return false;
      }
    }
    return true;
  }
  const fitDisplay = () => {
    const grid = Math.min(
      devicePixelRatio,
      3,
      Math.sqrt(displayPixels / (width * height))
    );
    fit(screen, width, height, grid);
  };
  const measureScene = () => {
    worldWidth = world.offsetWidth;
    worldHeight = world.offsetHeight;
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!viewport.hasAttribute("data-raster")) {
      queue.length = 0;
      focus.warmup = queue;
    }
    content = [...planes.children].map((node) => piece(node, images, focus));
    fitDisplay();
    changed = false;
  };
  const setView = (time: number) => {
    // A slow device can compose a moving frame on a smaller buffer.
    // Publish only the finished picture to the visible surface.
    const m = new DOMMatrixReadOnly(lastView);
    // Keep a single moving picture through the push off the desk and the
    // landing, including the holds at either end of the camera movement.
    const still = root.hasAttribute("data-still");
    const moving =
      time < movingUntil || (!still && root.hasAttribute("data-walking"));
    let target: Context = ctx;
    if (
      preview &&
      slowFrames >= 4 &&
      moving &&
      !still &&
      viewport.hasAttribute("data-raster") &&
      screen.width * screen.height > 540_000
    ) {
      fit(
        preview.canvas,
        width,
        height,
        Math.min(1, Math.sqrt(540_000 / (width * height)))
      );
      target = preview;
    }
    const grid = target.canvas;
    target.setTransform(
      grid.width / width,
      0,
      0,
      grid.height / height,
      grid.width * 0.5,
      grid.height * 0.5
    );
    target.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    target.translate(-worldWidth * 0.5, -worldHeight * 0.5);
    focus.zoomed = m.a > 1.08;
    focus.sharp = !moving && focus.zoomed;
    focus.stationary = slowFrames >= 4 && !moving && !focus.warmup;
    // Leave the rest of each frame to the gesture, the rig and compositing.
    focus.budget = 2;
    focus.limit = slowFrames >= 4 ? 1_900_000 : 7_000_000;
    return target;
  };
  const reveal = () => {
    if (viewport.hasAttribute("data-raster")) {
      return;
    }
    viewport.setAttribute("data-raster", "");
    for (const layer of planes.querySelectorAll<HTMLElement>("[data-plate]")) {
      layer.style.removeProperty("background-image");
    }
    onReady();
  };
  const trackMovement = (time: number) => {
    const view = movement.transform;
    if (view !== lastView) {
      lastView = view;
      movingUntil = time + 160;
    }
    // Never exchange renderers under the fingers. Keep the existing
    // picture in place until the first gesture settles.
    return (
      switching &&
      !viewport.hasAttribute("data-raster") &&
      (time < movingUntil ||
        viewport.hasAttribute("data-drag") ||
        root.hasAttribute("data-walking"))
    );
  };
  // Calibrate once, behind the poster or the live vectors. If a single
  // software paint already takes an entire refresh interval, choose a
  // grid on which the wall and desk can also be cached. Never resize a
  // visible surface to adapt to a gesture.
  const readyToShow = (start: number) => {
    if (viewport.hasAttribute("data-raster")) {
      return true;
    }
    if (focus.warmup) {
      focus.warmup = undefined;
      return false;
    }
    if (
      screen.width * screen.height > cachePixels &&
      performance.now() - start > 17
    ) {
      slowFrames = 4;
      displayPixels = cachePixels;
      fitDisplay();
      return false;
    }
    return true;
  };
  const draw = (time: number) => {
    if (document.hidden) {
      return;
    }
    if (trackMovement(time)) {
      frame.request(draw);
      return;
    }
    sampleCadence(time);
    if (changed) {
      measureScene();
    }
    if (!(width && height)) {
      return;
    }
    if (!prepare()) {
      frame.request(draw);
      return;
    }
    const target = setView(time);
    const start = performance.now();
    for (const child of content) {
      child.draw(target);
    }
    if (!readyToShow(start)) {
      frame.request(draw);
      return;
    }
    preview?.canvas.toggleAttribute("data-visible", target !== ctx);
    reveal();
    if (!root.hasAttribute("data-still") || time < activeUntil) {
      frame.request(draw);
    }
  };
  function invalidate() {
    activeUntil = performance.now() + 720;
    if (!(frame.scheduled || document.hidden)) {
      frame.request(draw);
    }
  }
  const observer = new ResizeObserver(() => {
    changed =
      width !== viewport.clientWidth ||
      height !== viewport.clientHeight ||
      worldWidth !== world.offsetWidth ||
      worldHeight !== world.offsetHeight;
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
  const close = () => {
    observer.disconnect();
    activity.disconnect();
    redraw.disconnect();
    frame.cancel();
    content = [];
    queue.length = 0;
    document.removeEventListener("visibilitychange", invalidate);
    screen.removeEventListener("contextlost", restore);
    preview?.canvas.removeEventListener("contextlost", restore);
    signal.removeEventListener("abort", close);
  };
  // Losing a graphics buffer must not take the room or its controls with it.
  // The originals are still decoded and share the current pose and lens.
  const restore = () => {
    const developing = !viewport.hasAttribute("data-raster");
    close();
    showOriginals();
    if (developing) {
      onReady();
    }
  };
  document.addEventListener("visibilitychange", invalidate);
  screen.addEventListener("contextlost", restore);
  preview?.canvas.addEventListener("contextlost", restore);
  signal.addEventListener("abort", close, { once: true });
  draw(performance.now());
  toggle();
  return true;
}
