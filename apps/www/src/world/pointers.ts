import type { Point } from "./inertia.ts";
import { contact } from "./inertia.ts";
import type { Viewfinder } from "./viewfinder.ts";
import { clamp } from "./weather.ts";

type Motion = "tap" | "tour" | "pan" | "pinch";

export function pointers(
  stage: HTMLElement,
  camera: Viewfinder,
  gaze: (x: number, y: number) => void,
  signal: AbortSignal,
  interrupt: () => void
) {
  const fingers = new Map<number, Point>();
  let motion: Motion = "tap";
  let origin: Point = { x: 0, y: 0 };
  let speed: Point = { x: 0, y: 0 };
  let last = 0;
  let dragged = false;
  const centre = () => {
    const [a, b] = fingers.values();
    return contact(a ?? origin, b);
  };

  function start(event: PointerEvent) {
    if (event.button !== 0 || fingers.size >= 2) {
      return;
    }
    const point = { x: event.clientX, y: event.clientY };
    speed = { x: 0, y: 0 };
    last = event.timeStamp;
    camera.catchGlide();
    if (fingers.size === 0) {
      origin = point;
      motion = "tap";
      dragged = false;
    } else {
      interrupt();
      camera.grab();
      motion = "pinch";
      dragged = true;
    }
    fingers.set(event.pointerId, point);
  }

  function hover(event: PointerEvent) {
    if (event.pointerType !== "mouse" || fingers.size) {
      return;
    }
    // Wheel zoom can move many targets under a stationary cursor. Resume
    // hover hints only on a deliberate pointer move.
    if (
      !stage.hasAttribute("data-pointing") &&
      event.target instanceof Element
    ) {
      stage.setAttribute("data-pointing", "");
      camera.caption(event.target.closest(".hit"));
    }
    const x = (event.clientX / stage.clientWidth) * 2 - 1;
    const y = (event.clientY / stage.clientHeight) * 2 - 1;
    camera.parallax(x, y);
    gaze(x, y);
  }

  function drag(event: PointerEvent) {
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (Math.hypot(dx, dy) < 5) {
      return false;
    }
    interrupt();
    camera.grab();
    motion =
      event.pointerType === "touch" &&
      camera.canTour() &&
      Math.abs(dy) > Math.abs(dx) * 1.45
        ? "tour"
        : "pan";
    dragged = true;
    return true;
  }

  function move(event: PointerEvent) {
    if (!fingers.has(event.pointerId)) {
      hover(event);
      return;
    }
    if (motion === "tap" && !drag(event)) {
      return;
    }
    // A touch starts with implicit capture on the hit child. Transferring
    // capture to the viewport dispatches a bubbling lostpointercapture on
    // that child. It is not a finger lift.
    if (!stage.hasPointerCapture(event.pointerId)) {
      stage.setPointerCapture(event.pointerId);
      stage.setAttribute("data-drag", "");
    }
    const before = centre();
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = centre();
    const delta = clamp(event.timeStamp - last, 4, 64);
    last = event.timeStamp;
    const weight = 1 - Math.exp(-delta / 32);
    speed = {
      x: speed.x * (1 - weight) + ((after.x - before.x) / delta) * weight,
      y: speed.y * (1 - weight) + ((after.y - before.y) / delta) * weight,
    };
    if (motion === "tour") {
      camera.swipe(after.y - before.y);
    } else {
      camera.track(before, after);
    }
  }

  function end(event: PointerEvent) {
    if (!fingers.delete(event.pointerId)) {
      return;
    }
    if (fingers.size) {
      motion = "pan";
      speed = { x: 0, y: 0 };
      last = event.timeStamp;
      return;
    }
    stage.removeAttribute("data-drag");
    if (event.type === "pointerup" && dragged && event.timeStamp - last < 75) {
      camera.release(speed, motion === "tour");
    }
    motion = "tap";
  }

  window.addEventListener(
    "blur",
    () => {
      fingers.clear();
      motion = "tap";
      dragged = false;
      stage.removeAttribute("data-drag");
    },
    { signal }
  );
  stage.addEventListener("pointerdown", start, { signal });
  stage.addEventListener("pointermove", move, { signal });
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.addEventListener(
    "lostpointercapture",
    (event) => {
      if (event.target === stage) {
        end(event);
      }
    },
    { signal }
  );
  stage.addEventListener(
    "pointerleave",
    (event) => {
      if (event.pointerType === "mouse" && !fingers.size) {
        camera.parallax(0, 0);
        gaze(0, 0);
      }
    },
    { signal }
  );
  return {
    active: () => fingers.size > 0,
    consumeDrag: () => {
      const result = dragged;
      dragged = false;
      return result;
    },
  };
}
