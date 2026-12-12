import type { Model } from "#www/src/state";
import { Message } from "#www/src/state";
import type { Viewfinder } from "./camera.ts";
import { bookAt, printAt } from "./objects.ts";
import { clamp } from "./weather.ts";

export type Send = (message: Message) => void;

interface Input {
  readonly camera: Viewfinder;
  readonly gaze: (x: number, y: number) => void;
  readonly read: () => Model;
  readonly send: Send;
  readonly signal: AbortSignal;
  readonly stage: HTMLElement;
}

export function controls({ stage, read, send, camera, signal, gaze }: Input) {
  const pointers = new Map<number, { x: number; y: number }>();
  let origin = { x: 0, y: 0 };
  let moved = false;
  let pinch = 0;
  const distance = () => {
    const [a, b] = pointers.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  stage.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) {
        return;
      }
      if (!pointers.size) {
        moved = false;
        origin = { x: event.clientX, y: event.clientY };
      }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        pinch = distance();
        moved = true;
      }
    },
    { signal }
  );

  stage.addEventListener(
    "pointermove",
    (event) => {
      const pointer = pointers.get(event.pointerId);
      const x = event.clientX,
        y = event.clientY;
      if (!pointer) {
        if (event.pointerType === "mouse") {
          const u = (x / stage.clientWidth - 0.5) * 2;
          const v = (y / stage.clientHeight - 0.5) * 2;
          camera.parallax(u, v);
          gaze(u, v);
        }
        return;
      }
      if (!moved && Math.hypot(x - origin.x, y - origin.y) < 6) {
        return;
      }
      moved = true;
      if (!stage.hasPointerCapture(event.pointerId)) {
        stage.setPointerCapture(event.pointerId);
      }
      stage.setAttribute("data-drag", "");
      pointers.set(event.pointerId, { x, y });
      if (pointers.size === 2) {
        const size = distance();
        const [a, b] = pointers.values();
        if (pinch && size && a && b) {
          camera.zoom(size / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2, true);
        }
        pinch = size;
      } else {
        camera.pan(x - pointer.x, y - pointer.y, true);
      }
    },
    { signal }
  );
  const release = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    if (!pointers.size) {
      stage.removeAttribute("data-drag");
    }
  };
  stage.addEventListener("pointerup", release, { signal });
  stage.addEventListener("pointercancel", release, { signal });
  stage.addEventListener("lostpointercapture", release, { signal });
  stage.addEventListener(
    "pointerleave",
    () => {
      if (!pointers.size) {
        camera.parallax(0, 0);
        gaze(0, 0);
      }
    },
    { signal }
  );

  function selectObject(event: MouseEvent) {
    if (
      !(event.target instanceof Element) ||
      event.detail === 0 ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    const hit = event.target.closest<HTMLElement>(".hit-books,.hit-board");
    if (!hit) {
      return;
    }
    const rect = hit.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    if (hit.dataset.target === "books") {
      send(Message.SelectedBook({ index: bookAt(x, y) ?? 0 }));
    } else {
      send(Message.SelectedMemory({ index: printAt(x, y) ?? 0 }));
    }
  }
  // Effect delegates clicks at the application container. Capture the
  // gesture before the target action changes the current scene or URL.
  document.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof Element && stage.contains(event.target))) {
        return;
      }
      if (event.detail && moved) {
        event.preventDefault();
        event.stopImmediatePropagation();
        moved = false;
        return;
      }
      if (read().clean) {
        send(Message.ToggledView());
        return;
      }
      selectObject(event);
    },
    { signal, capture: true }
  );
  stage.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || event.metaKey) {
        return;
      }
      event.preventDefault();
      const delta = event.deltaY || event.deltaX;
      camera.wheel(
        clamp(delta * (event.deltaMode === 0 ? 1 / 429 : 0.074), -0.6, 0.6)
      );
    },
    { passive: false, signal }
  );
  stage.addEventListener(
    "pointerover",
    (event) => {
      if (event.pointerType === "mouse" && event.target instanceof Element) {
        camera.caption(event.target.closest(".hit"));
      }
    },
    { signal }
  );
  stage.addEventListener(
    "focusin",
    (event) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.matches(".hit:focus-visible")
      ) {
        camera.focus(event.target);
        camera.caption(event.target);
      }
    },
    { signal }
  );

  function dismiss(m: Model) {
    if (m.clean) {
      send(Message.ToggledView());
    } else if (m.help) {
      send(Message.ToggledHelp());
    } else if (m.clock) {
      send(Message.ClosedClock());
    } else if (m.route._tag !== "Studio") {
      send(Message.DismissedPage());
    } else if (m.sleeping) {
      send(Message.ToggledSleep());
    } else {
      camera.reset();
    }
  }

  document.addEventListener(
    "keydown",
    (event) => {
      const m = read();
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {
        return;
      }
      if (event.key === "Escape" || (m.clean && event.key === "?")) {
        dismiss(m);
        return;
      }
      if (
        m.clock ||
        m.help ||
        m.route._tag !== "Studio" ||
        event.target instanceof HTMLInputElement
      ) {
        return;
      }
      const keys: Record<string, () => void> = {
        ArrowLeft: () => camera.pan(165, 0),
        ArrowRight: () => camera.pan(-165, 0),
        ArrowDown: () => camera.pan(0, -120),
        ArrowUp: () => camera.pan(0, 120),
        PageUp: () => camera.wheel(-1),
        PageDown: () => camera.wheel(1),
        Home: camera.reset,
        "+": () => camera.zoom(1.3),
        "=": () => camera.zoom(1.3),
        "-": () => camera.zoom(1 / 1.3),
        "?": () => send(Message.ToggledHelp()),
      };
      if (Object.hasOwn(keys, event.key)) {
        event.preventDefault();
        keys[event.key]?.();
      }
    },
    { signal }
  );
}
