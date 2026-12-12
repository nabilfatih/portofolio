import type { Page } from "#www/src/routes";
import { moon } from "./geometry.ts";
import type { Contact, Point } from "./inertia.ts";
import { followAxis, glide, underFingers } from "./inertia.ts";
import type { Climate } from "./weather.ts";
import { clamp, smooth, sunlight } from "./weather.ts";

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
  const x = sun.daylight > 0.5 ? sun.x : moon.x;
  const y = sun.daylight > 0.5 ? sun.y : moon.y;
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

interface Departure {
  readonly stop: number;
  readonly view: Camera;
}

export function travel(
  position: number,
  span = 2400,
  departure?: Departure
): Camera {
  const bounded = clamp(position, 0, tour.length - 1);
  const index = Math.floor(bounded);
  const at = (i: number) =>
    i === departure?.stop ? departure.view : fit(tour[i] ?? home, span);
  const from = at(index);
  const to = at(index + 1);
  const amount = smooth(bounded - index);
  const view = interpolate(from, to, amount);
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const pullBack = clamp(distance / span - 0.21, 0, 0.82);
  // A long track across the room feels faster through a long lens.
  // Widen the shot between objects and only push in near a destination.
  return {
    ...view,
    zoom: mix(view.zoom, 1, 4 * amount * (1 - amount) * pullBack),
  };
}

export const stops = tour.length - 1;
function nearestStop(view: Camera) {
  let nearest = 0;
  let gap = Number.POSITIVE_INFINITY;
  for (const [index, point] of tour.entries()) {
    const distance = Math.hypot(
      view.x - point.x,
      view.y - point.y,
      (view.zoom - point.zoom) * 160
    );
    if (distance < gap) {
      gap = distance;
      nearest = index;
    }
  }
  return nearest;
}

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
    [viewport.querySelector<HTMLElement>(".hit-leaves"), depth.foreground],
  ] as const;
  const pins = [...viewport.querySelectorAll<HTMLElement>(".anchor.marked")];
  let highlighted: HTMLElement | undefined;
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
  const frequency = 0.021;
  let velocity = { x: 0, y: 0, zoom: 0 };
  let coasting = 0;
  let touring = true;
  let departure: Departure | undefined;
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
    if (pin.classList.contains("plain")) {
      highlighted = pin;
      pin.style.transform = `translate(-50%,-50%) scale(${1 / actual.zoom})`;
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
      const size = `translate(-50%,-50%) scale(${1 / zoom})`;
      for (const pin of pins) {
        pin.style.transform = size;
      }
      if (highlighted) {
        highlighted.style.transform = size;
      }
    }
  };

  function stop() {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(coasting);
    frame = 0;
    coasting = 0;
    last = 0;
    velocity = { x: 0, y: 0, zoom: 0 };
  }

  function tick(time: number) {
    const elapsed = last ? clamp(time - last, 0, 120) : 12;
    last = time;
    const x = followAxis(actual.x, velocity.x, current.x, elapsed, frequency);
    const y = followAxis(actual.y, velocity.y, current.y, elapsed, frequency);
    const zoom = followAxis(
      actual.zoom,
      velocity.zoom,
      current.zoom,
      elapsed,
      frequency
    );
    actual = contain({ x: x.value, y: y.value, zoom: zoom.value }, w, h, base);
    velocity = { x: x.speed, y: y.speed, zoom: zoom.speed };
    const amount = 1 - Math.exp(-elapsed / 92);
    driftX = mix(driftX, aimX, amount);
    driftY = mix(driftY, aimY, amount);
    const close =
      Math.abs(current.x - actual.x) +
        Math.abs(current.y - actual.y) +
        Math.abs(aimX - driftX) +
        Math.abs(aimY - driftY) <
        0.12 &&
      Math.abs(current.zoom - actual.zoom) < 0.000_15 &&
      Math.hypot(x.speed, y.speed, zoom.speed * 100) < 0.01;
    if (close) {
      actual = current;
      driftX = aimX;
      driftY = aimY;
      stop();
    } else {
      frame = requestAnimationFrame(tick);
    }
    draw();
    if (close) {
      caption(viewport.querySelector(".hit:focus-visible, .hit:hover"));
    }
  }

  function place(destination: Camera) {
    desired = destination;
    current = contain(desired, w, h, base);
    const moved =
      current.zoom > 1.01 ||
      Math.abs(current.x - 960) + Math.abs(current.y - 540) > 16;
    parent.toggleAttribute("data-moved", moved);
    if (moved && !viewport.hasAttribute("data-developed")) {
      viewport.setAttribute("data-extended", "");
    }
  }

  function go(destination: Camera, instant = false) {
    cancelAnimationFrame(coasting);
    coasting = 0;
    place(destination);
    if (instant || fixed) {
      stop();
      actual = current;
      draw();
    } else if (!frame) {
      frame = requestAnimationFrame(tick);
    }
  }

  function grab() {
    // When a finger catches a moving camera the measured view is the new
    // origin. Do not jump ahead to the last wheel or keyboard destination.
    if (
      frame &&
      (Math.abs(current.zoom - actual.zoom) > 0.001 ||
        Math.hypot(current.x - actual.x, current.y - actual.y) > 0.5)
    ) {
      touring = false;
    }
    stop();
    desired = actual;
    current = actual;
    aimX = driftX;
    aimY = driftY;
  }

  function shiftBy(x: number, y: number) {
    return {
      x: current.x - x / (base * current.zoom),
      y: current.y - y / (base * current.zoom),
      zoom: current.zoom,
    };
  }

  function scroll(by: number, direct = false) {
    if (!touring) {
      position = nearestStop(actual);
      departure = { stop: position, view: actual };
    }
    if (position === stops && by > 0) {
      position = 0;
    } else if (position === 0 && by < 0) {
      position = stops;
    }
    if (
      departure &&
      departure.stop !== position &&
      Math.abs(departure.stop - position) === stops
    ) {
      departure = { ...departure, stop: position };
    }
    position = clamp(position + by, 0, stops);
    touring = true;
    if (departure && Math.abs(position - departure.stop) >= 1) {
      departure = undefined;
    }
    const view = travel(position, w / base, departure);
    if (direct) {
      place(view);
      actual = current;
      draw();
    } else {
      go(view);
    }
  }

  const swipeScale = () => 1 / Math.min(455, Math.max(260, h * 0.52));

  function release(speed: Point, swipe: boolean) {
    if (fixed || Math.hypot(speed.x, speed.y) < 0.065) {
      return;
    }
    let previous = performance.now();
    let vx = swipe ? 0 : clamp(speed.x, -3.3, 3.3);
    let vy = clamp(speed.y, -3.3, 3.3);
    const coast = (time: number) => {
      const dt = clamp(time - previous, 0, 120);
      previous = time;
      const x = glide(vx, dt);
      const y = glide(vy, dt);
      vx = x.speed;
      vy = y.speed;
      if (swipe) {
        scroll(-y.distance * swipeScale(), true);
      } else {
        const before = current;
        place(shiftBy(x.distance, y.distance));
        if (dt && before.x === current.x) {
          vx = 0;
        }
        if (dt && before.y === current.y) {
          vy = 0;
        }
        actual = current;
        draw();
      }
      coasting = Math.hypot(vx, vy) > 0.012 ? requestAnimationFrame(coast) : 0;
    };
    coasting = requestAnimationFrame(coast);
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
    go: (destination: Camera, instant = false) => {
      touring = false;
      go(destination, instant);
    },
    caption,
    aspect: () => w / h,
    view: () => actual,
    reset: () => {
      position = 0;
      touring = true;
      departure = undefined;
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
      if (fixed || coasting) {
        return;
      }
      aimX = -x * 7;
      aimY = -y * 4;
      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    },
    grab,
    release,
    canTour: () => touring || actual.zoom <= 1.07,
    catchGlide: () => {
      if (coasting) {
        grab();
      }
    },
    swipe: (delta: number) => scroll(-delta * swipeScale(), true),
    wheel: (by: number) => scroll(by),
    track: (before: Contact, after: Contact) => {
      touring = false;
      place(underFingers(current, before, after, w, h, base));
      actual = current;
      draw();
    },
    pan: (x: number, y: number) => {
      touring = false;
      go(shiftBy(x, y));
    },
    zoom: (multiplier: number, x = w / 2, y = h / 2) => {
      touring = false;
      go(
        underFingers(
          current,
          { x, y, radius: 1 },
          { x, y, radius: multiplier },
          w,
          h,
          base
        )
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
        touring = false;
        go({ x: x * 24 - 240, y: y * 13.2 - 120, zoom: 1.2 });
      }
    },
    close: () => {
      observer.disconnect();
      stop();
    },
  };
}

export type Viewfinder = ReturnType<typeof viewfinder>;
