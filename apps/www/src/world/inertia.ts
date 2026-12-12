import type { Camera } from "./camera.ts";
import { home } from "./camera.ts";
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

// The screen translation is the product of the camera offset and zoom.
// Smooth the three components of that projection with the same response.
// A fixed cursor anchor then stays fixed even during an interrupted zoom.
export function projectMotion(
  from: Camera,
  speed: Camera,
  target: Camera,
  elapsed: number,
  frequency: number
) {
  const follow = (axis: "x" | "y") =>
    followAxis(
      (from[axis] - home[axis]) * from.zoom,
      speed[axis],
      (target[axis] - home[axis]) * target.zoom,
      elapsed,
      frequency
    );
  const x = follow("x");
  const y = follow("y");
  const zoom = followAxis(
    from.zoom,
    speed.zoom,
    target.zoom,
    elapsed,
    frequency
  );
  return {
    view: {
      x: home.x + x.value / zoom.value,
      y: home.y + y.value / zoom.value,
      zoom: zoom.value,
    },
    speed: { x: x.speed, y: y.speed, zoom: zoom.speed },
  };
}

export function glide(speed: number, elapsed: number, friction = 156) {
  const decay = Math.exp(-elapsed / friction);
  return { distance: speed * friction * (1 - decay), speed: speed * decay };
}

// Wheel hardware sends anything from subpixel deltas to hundreds of lines
// per second. Admit a single detent immediately and bound sustained travel
// by elapsed time, independent of how often the browser delivers events.
export function wheelInput() {
  let last = 0;
  let lead = 0;
  return (delta: number, now: number) => {
    const dt = Math.max(0, now - last);
    last = now;
    lead = Math.sign(lead) * Math.max(0, Math.abs(lead) - dt * 1.25);
    const previous = lead;
    lead = clamp(lead + clamp(delta, -112, 112), -112, 112);
    return lead - previous;
  };
}
