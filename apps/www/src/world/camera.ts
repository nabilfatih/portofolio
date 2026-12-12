import type { Page } from "#www/src/routes";
import type { Climate } from "./weather.ts";
import { clamp, sunlight } from "./weather.ts";

export interface Camera {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

export const home: Camera = { x: 960, y: 540, zoom: 1 };
export const views = {
  head: { x: 940, y: 427, zoom: 1.55 },
  display: { x: 372, y: 550, zoom: 1.9 },
  board: { x: 557, y: 237, zoom: 2.22 },
  books: { x: 126, y: 330, zoom: 2.55 },
  window: { x: 1495, y: 386, zoom: 1.72 },
  bed: { x: 1736, y: 666, zoom: 1.68 },
  cat: { x: 1360, y: 839, zoom: 2.05 },
  letter: { x: 1060, y: 907, zoom: 2.17 },
} as const satisfies Record<string, Camera>;

const tour = [
  home,
  views.head,
  views.display,
  views.board,
  views.books,
  views.window,
  views.bed,
  views.cat,
  views.letter,
  home,
];

export function pageCamera(page: Page["_tag"]): Camera {
  switch (page) {
    case "Work":
    case "Project":
      return views.display;
    case "Resume":
    case "Story":
      return views.board;
    case "Books":
      return views.books;
    case "Contact":
    case "Privacy":
      return views.letter;
    default:
      return home;
  }
}

// On narrow displays the only unobstructed view is above the clock drawer.
export function weatherCamera(
  width: number,
  height: number,
  climate: Climate
): Camera {
  const sun = sunlight(climate);
  const x = sun.daylight > 0.5 ? sun.x : 1482;
  const y = sun.daylight > 0.5 ? sun.y : 235;
  if (height < 526 && width >= 700) {
    return { x: x - 332, y: y + 26, zoom: 1.72 };
  }
  if (width / height > 0.94) {
    return views.window;
  }
  return { x: x + 68, y: y + 226, zoom: 1.32 };
}

export function contain(
  camera: Camera,
  width: number,
  height: number,
  scale: number
): Camera {
  const zoom = clamp(camera.zoom, 1, 3.8);
  const xRoom = Math.max(0, 1166 - width / (2 * scale * zoom));
  const yRoom = Math.max(0, 641 - height / (2 * scale * zoom));
  return {
    x: clamp(camera.x, 960 - xRoom, 960 + xRoom),
    y: clamp(camera.y, 540 - yRoom, 540 + yRoom),
    zoom,
  };
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function interpolate(a: Camera, b: Camera, t: number): Camera {
  return {
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t),
    zoom: mix(a.zoom, b.zoom, t),
  };
}

const widths = new Map<Camera, number>([
  [views.board, 518],
  [views.books, 303],
  [views.cat, 419],
  [views.head, 348],
  [views.display, 353],
  [views.letter, 294],
]);
function fit(view: Camera, span: number): Camera {
  const width = widths.get(view);
  if (!width) {
    return view;
  }
  return { ...view, zoom: clamp(span / width, 1, view.zoom) };
}

export function travel(position: number, span = 2400): Camera {
  const bounded = clamp(position, 0, tour.length - 1);
  const index = Math.floor(bounded);
  return interpolate(
    fit(tour[index] ?? home, span),
    fit(tour[index + 1] ?? home, span),
    bounded - index
  );
}

export const stops = tour.length - 1;

export const depth = {
  vista: 0.115,
  architecture: 0.028,
  rig: 0,
  foreground: -0.07,
} as const;

export function viewfinder(parent: HTMLElement, viewport: HTMLElement) {
  const world = viewport.querySelector<HTMLElement>(".world");
  const lens = viewport.querySelector<HTMLElement>(".lens");
  if (!(world && lens)) {
    throw new Error("Missing studio camera");
  }
  const moving = [
    [viewport.querySelector<HTMLElement>(".vista"), depth.vista],
    [viewport.querySelector<HTMLElement>(".architecture"), depth.architecture],
    [viewport.querySelector<HTMLElement>(".p-foliage"), depth.foreground],
    [viewport.querySelector<HTMLElement>(".p-leaves"), depth.foreground],
  ] as const;
  const pins = [...viewport.querySelectorAll<HTMLElement>(".anchor")];
  const wallTargets = [
    ...viewport.querySelectorAll<HTMLElement>(
      ".hit-board,.hit-books,.hit-clock,.hit-curtain,.hit-camera"
    ),
  ];
  const distantTargets = [
    ...viewport.querySelectorAll<HTMLElement>(".hit-ship,.hit-window"),
  ];

  let actual = home;
  let desired = home;
  let current = home;
  let previousZoom = 0;
  let w = 0;
  let h = 0;
  let base = 1;
  let position = 0;
  let frame = 0;
  let last = 0;
  let response = 105;
  let fixed = false;
  let driftX = 0;
  let driftY = 0;
  let aimX = 0;
  let aimY = 0;

  // Anchors keep the same apparent size while their parent moves with
  // the lens. Fit the label on entry and at rest, never on every frame.
  function caption(hit: Element | null) {
    const label = hit?.querySelector<HTMLElement>(".hint");
    const pin = label?.parentElement;
    if (!(pin && label)) {
      return;
    }
    const box = pin.getBoundingClientRect();
    const width = label.offsetWidth;
    const height = label.offsetHeight;
    const x = box.left + label.offsetLeft;
    const y = box.top + label.offsetTop;
    const left = clamp(x, 12, w - width - 12);
    const nav = parent.querySelector(".main-nav")?.getBoundingClientRect();
    const top = nav && left + width > nav.left - 8 ? nav.bottom + 8 : 10;
    const bottom = h - height - 90;
    const above = clamp(y, top, bottom);
    label.style.translate = `${Math.round(left - x)}px ${Math.round(above - y)}px`;
  }

  const draw = () => {
    const { x, y, zoom } = actual;
    const dx = 960 - x;
    const dy = 540 - y;
    const scale = base * zoom;
    lens.style.transform = `translate3d(${(dx + driftX) * scale}px,${(dy + driftY) * scale}px,0) scale(${zoom})`;
    // Keep near objects locked together, including hands, keys and desk.
    // The light and the room move much less than the view beyond the glass.
    const shift = (factor: number) =>
      `translate3d(${(-dx + driftX * 7) * factor * base}px,${(-dy + driftY * 7) * factor * base}px,0)`;
    for (const [element, factor] of moving) {
      if (element) {
        element.style.transform = shift(factor);
      }
    }
    for (const item of wallTargets) {
      item.style.transform = shift(depth.architecture);
    }
    for (const item of distantTargets) {
      item.style.transform = shift(depth.vista);
    }
    // Anchors are measured in CSS pixels. Only the lens transform scales
    // them. Responsive room width already sets their layout coordinates.
    if (previousZoom !== zoom) {
      previousZoom = zoom;
      for (const pin of pins) {
        pin.style.transform = `translate(-50%,-50%) scale(${1 / zoom})`;
      }
    }
  };

  function tick(time: number) {
    const elapsed = last ? Math.min(time - last, 48) : 16;
    last = time;
    const t = fixed ? 1 : 1 - Math.exp(-elapsed / response);
    actual = interpolate(actual, current, t);
    driftX = mix(driftX, aimX, t);
    driftY = mix(driftY, aimY, t);
    const close =
      Math.abs(current.x - actual.x) +
        Math.abs(current.y - actual.y) +
        Math.abs(aimX - driftX) +
        Math.abs(aimY - driftY) <
        0.18 && Math.abs(current.zoom - actual.zoom) < 0.0002;
    if (close) {
      actual = current;
      driftX = aimX;
      driftY = aimY;
      last = 0;
      frame = 0;
    } else {
      frame = requestAnimationFrame(tick);
    }
    draw();
    if (close) {
      caption(viewport.querySelector(".hit:focus-visible, .hit:hover"));
    }
  }

  function go(destination: Camera, instant = false, follow = false) {
    response = follow ? 43 : 105;
    desired = destination;
    current = contain(desired, w, h, base);
    const moved =
      current.zoom > 1.01 ||
      Math.abs(current.x - 960) + Math.abs(current.y - 540) > 16;
    parent.toggleAttribute("data-moved", moved);
    // Keep the side scenery on screen while the camera is travelling back
    // from a deep link, even when the live layers are still in flight.
    if (moved && !viewport.hasAttribute("data-developed")) {
      viewport.setAttribute("data-extended", "");
    }
    if (instant || fixed) {
      actual = current;
      draw();
    } else if (!frame) {
      frame = requestAnimationFrame(tick);
    }
  }
  function resize() {
    w = viewport.clientWidth;
    h = viewport.clientHeight;
    base = world ? world.offsetWidth / 2400 : 1;
    if (base > 0) {
      go(desired, true);
    }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  resize();

  return {
    go,
    caption,
    aspect: () => w / h,
    reset: () => {
      position = 0;
      go(home);
    },
    reduce: (value: boolean) => {
      fixed = value;
      if (fixed) {
        driftX = 0;
        driftY = 0;
        aimX = 0;
        aimY = 0;
        go(current, true);
      }
    },
    parallax: (x: number, y: number) => {
      if (fixed) {
        return;
      }
      aimX = -x * 7;
      aimY = -y * 4;
      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    },
    wheel: (by: number) => {
      if (position === stops && by > 0) {
        position = 0;
      } else if (position === 0 && by < 0) {
        position = stops;
      }
      position = clamp(position + by, 0, stops);
      go(travel(position, w / base));
    },
    pan: (x: number, y: number, direct = false) =>
      go(
        {
          x: current.x - x / (base * current.zoom),
          y: current.y - y / (base * current.zoom),
          zoom: current.zoom,
        },
        direct
      ),
    zoom: (multiplier: number, x = w / 2, y = h / 2, direct = false) => {
      const next = clamp(current.zoom * multiplier, 1, 3.8);
      const change = (1 / current.zoom - 1 / next) / base;
      go(
        {
          x: current.x + (x - w / 2) * change,
          y: current.y + (y - h / 2) * change,
          zoom: next,
        },
        direct
      );
    },
    focus: (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      if (r.left < 0 || r.right > w || r.top < 0 || r.bottom > h) {
        const x =
          Number.parseFloat(el.style.left) +
          Number.parseFloat(el.style.width) / 2;
        const y =
          Number.parseFloat(el.style.top) +
          Number.parseFloat(el.style.height) / 2;
        go({ x: x * 24 - 240, y: y * 13.2 - 120, zoom: 1.2 });
      }
    },
    close: () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}

export type Viewfinder = ReturnType<typeof viewfinder>;
