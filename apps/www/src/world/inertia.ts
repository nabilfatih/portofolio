import type { Camera } from "./camera.ts";
import { clamp } from "./weather.ts";

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Contact extends Point {
  readonly radius: number;
}

export function contact(first: Point, second?: Point): Contact {
  if (!second) {
    return { ...first, radius: 0 };
  }
  return {
    x: (first.x + second.x) * 0.5,
    y: (first.y + second.y) * 0.5,
    radius: Math.hypot(first.x - second.x, first.y - second.y) * 0.5,
  };
}

// A point in the room belongs to the fingers until release. Solving once
// for their old and new centres handles pinch and translation together.
export function underFingers(
  view: Camera,
  before: Contact,
  after: Contact,
  width: number,
  height: number,
  base: number
): Camera {
  const ratio =
    before.radius > 0 && after.radius > 0 ? after.radius / before.radius : 1;
  const zoom = clamp(view.zoom * ratio, 1, 3.8);
  const oldScale = base * view.zoom;
  const newScale = base * zoom;
  return {
    x:
      view.x +
      (before.x - width / 2) / oldScale -
      (after.x - width / 2) / newScale,
    y:
      view.y +
      (before.y - height / 2) / oldScale -
      (after.y - height / 2) / newScale,
    zoom,
  };
}

// Exact solution of a critically damped spring, in milliseconds. Retain
// velocity when redirecting an unfinished camera move.
export function followAxis(
  position: number,
  speed: number,
  goal: number,
  elapsed: number,
  frequency: number
) {
  const gap = position - goal;
  const impulse = speed + frequency * gap;
  const decay = Math.exp(-frequency * elapsed);
  return {
    value: goal + (gap + impulse * elapsed) * decay,
    speed: (speed - frequency * impulse * elapsed) * decay,
  };
}

export function glide(speed: number, elapsed: number) {
  const friction = 184;
  const decay = Math.exp(-elapsed / friction);
  return { distance: speed * friction * (1 - decay), speed: speed * decay };
}
