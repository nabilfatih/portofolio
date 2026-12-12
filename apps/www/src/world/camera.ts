import type { Page } from "#www/src/routes";
import { moon } from "./geometry.ts";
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

export interface Departure {
  readonly stop: number;
  readonly view: Camera;
}

// Page keys explicitly frame one object. Keep continuous exploration wider
// so ordinary scrolling doesn't keep pushing in and out between objects.
export function travel(position: number, span = 2400): Camera {
  const index = clamp(Math.round(position), 0, stops);
  return fit(tour[index] ?? home, span);
}

export function scan(
  position: number,
  pixels: number,
  width: number,
  height: number,
  base: number,
  departure?: Departure,
  touch = false
) {
  const at = (index: number) => {
    if (departure?.stop === index) {
      return departure.view;
    }
    const point = travel(index, width / base);
    const zoom = Math.min(point.zoom, width < height ? 1.42 : 1.26);
    return contain({ ...point, zoom }, width, height, base);
  };
  const sign = pixels < 0 ? -1 : 1;
  let left = Math.abs(pixels);
  let stop = sign > 0 ? Math.floor(position) : Math.ceil(position);
  let phase = Math.abs(position - stop);
  let view = at(stop);
  // Express progress in screen distance. Covering the room from the shelf
  // to the window takes more input than moving to the next print.
  while (left > 0 && stop + sign >= 0 && stop + sign <= stops) {
    const next = at(stop + sign);
    const pan =
      base *
      Math.max(view.zoom, next.zoom) *
      Math.hypot(view.x - next.x, view.y - next.y);
    const zoom =
      Math.hypot(width, height) *
      0.5 *
      Math.abs(Math.log(next.zoom / view.zoom));
    const distance = touch
      ? Math.max(clamp(height * 0.58, 392, 515), (pan + zoom) * 1.22)
      : Math.max(920, (pan + zoom) * 2.2);
    const available = (1 - phase) * distance;
    if (left < available) {
      phase += left / distance;
      return {
        position: stop + sign * phase,
        view: interpolate(view, next, smooth(phase)),
      };
    }
    stop += sign;
    view = next;
    left -= available;
    phase = 0;
  }
  return { position: stop, view };
}

export const stops = tour.length - 1;
export function nearestStop(view: Camera) {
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
