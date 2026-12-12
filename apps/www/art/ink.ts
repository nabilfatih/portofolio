import type { Bounds } from "#www/src/world/layout";

export const ink = "#271922";
export const sepia = "#4d2723";

export const n = (value: number) => Math.round(value * 100) / 100;

/** Repeatable marks give grain and foliage stable positions across renders. */
export function random(seed: number) {
  let state = seed;
  return (min = 0, max = 1) => {
    state = (state * 16_807) % 2_147_483_647;
    return min + (state / 2_147_483_647) * (max - min);
  };
}

export const repeat = (count: number, render: (index: number) => string) =>
  Array.from({ length: count }, (_, i) => render(i)).join("");

export function svg([x, y, w, h]: Bounds, content: string, scale = 1) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}" viewBox="${x} ${y} ${w} ${h}" stroke-linejoin="round" stroke-linecap="round">${content}</svg>`;
}

const coat = (fill: string, stroke: string, width: number) =>
  `fill="${fill}"${width ? ` stroke="${stroke}" stroke-width="${width}"` : ""}`;

export const path = (d: string, fill: string, stroke = ink, width = 0) =>
  `<path d="${d}" ${coat(fill, stroke, width)}/>`;

export const line = (d: string, stroke = ink, width = 2) =>
  path(d, "none", stroke, width);

export const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  r = 0,
  stroke = ink,
  width = 0
) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" ${coat(fill, stroke, width)}/>`;

// Compound paths can stamp hundreds of overlapping ovals as one silhouette.
// Trace each loop in the same direction to keep the nonzero fill continuous.
export function ovalLoop(x: number, y: number, rx: number, ry = rx) {
  const arc = `a${n(rx)} ${n(ry)} 0 0 1`;
  const width = n(2 * n(rx));
  return `M${n(x - rx)} ${n(y)}${arc} ${width} 0${arc} -${width} 0Z`;
}

export const oval = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  stroke = ink,
  width = 0
) =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" ${coat(fill, stroke, width)}/>`;

export const dot = (
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke = ink,
  width = 0
) => oval(x, y, r, r, fill, stroke, width);

export const group = (transform: string, children: string) =>
  `<g transform="${transform}">${children}</g>`;

export const move = (
  x: number,
  y: number,
  children: string,
  angle = 0,
  scale = 1
) =>
  group(
    `translate(${n(x)} ${n(y)}) rotate(${n(angle)}) scale(${n(scale)})`,
    children
  );

export const fade = (opacity: number, children: string) =>
  `<g opacity="${opacity}">${children}</g>`;

export const clip = (id: string, shape: string, children: string) =>
  `<defs><clipPath id="${id}">${shape}</clipPath></defs><g clip-path="url(#${id})">${children}</g>`;

export const paint = (id: string) => `url(#${id})`;

export type Stop = string | readonly [number, string, number?];

function stops(colors: readonly Stop[]) {
  return colors
    .map((stop, i) => {
      const [offset, color, opacity = 1] =
        typeof stop === "string" ? [i / (colors.length - 1), stop] : stop;
      return `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`;
    })
    .join("");
}

export function gradient(id: string, colors: readonly Stop[], x = 0, y = 1) {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x}" y2="${y}">${stops(colors)}</linearGradient></defs>`;
}

export const radial = (id: string, colors: readonly Stop[]) =>
  `<defs><radialGradient id="${id}">${stops(colors)}</radialGradient></defs>`;

export function glow(id: string, color: string, opacity: number) {
  return radial(id, [
    [0, color, opacity],
    [0.42, color, opacity * 0.45],
    [1, color, 0],
  ]);
}

export function pattern(
  id: string,
  w: number,
  h: number,
  children: string,
  transform = ""
) {
  return `<defs><pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="${transform}">${children}</pattern></defs>`;
}

export function star(x: number, y: number, size: number, color: string) {
  return move(
    x,
    y,
    path("M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12", color),
    0,
    size / 12
  );
}
