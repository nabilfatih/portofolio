import type { Model } from "#www/src/state";
import { Message } from "#www/src/state";
import { wheelInput } from "./inertia.ts";
import { bookAt, printAt } from "./objects.ts";
import { pointers } from "./pointers.ts";
import type { Viewfinder } from "./viewfinder.ts";

export type Send = (message: Message) => void;

interface Input {
  readonly camera: Viewfinder;
  readonly gaze: (x: number, y: number) => void;
  readonly interrupt: () => void;
  readonly read: () => Model;
  readonly send: Send;
  readonly signal: AbortSignal;
  readonly stage: HTMLElement;
}

export function controls({
  stage,
  read,
  send,
  camera,
  signal,
  gaze,
  interrupt,
}: Input) {
  const touch = pointers(stage, camera, gaze, signal, interrupt);

  // Safari reports trackpad pinches as scale gestures. iOS also dispatches
  // pointer events for the same fingers, so use only one source at a time.
  let previousScale = 1;
  let gesturing = false;
  function endGesture() {
    gesturing = false;
    previousScale = 1;
  }
  window.addEventListener("blur", endGesture, { signal });
  window.addEventListener("gestureend", endGesture, { signal, capture: true });
  stage.addEventListener(
    "gesturestart",
    (event) => {
      event.preventDefault();
      previousScale = 1;
      gesturing = true;
      stage.removeAttribute("data-pointing");
      if (!touch.active()) {
        camera.grab();
      }
    },
    { signal, passive: false }
  );
  stage.addEventListener(
    "gesturechange",
    (event) => {
      event.preventDefault();
      if (
        touch.active() ||
        !("scale" in event) ||
        typeof event.scale !== "number" ||
        !Number.isFinite(event.scale) ||
        event.scale <= 0
      ) {
        return;
      }
      const clientX =
        "clientX" in event && typeof event.clientX === "number"
          ? event.clientX
          : undefined;
      const clientY =
        "clientY" in event && typeof event.clientY === "number"
          ? event.clientY
          : undefined;
      interrupt();
      camera.zoom(event.scale / previousScale, clientX, clientY, true);
      previousScale = event.scale;
    },
    { signal, passive: false }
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
      if (event.detail && touch.consumeDrag()) {
        event.preventDefault();
        event.stopImmediatePropagation();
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
  const vertical = wheelInput();
  const horizontal = wheelInput();
  const magnify = wheelInput();
  stage.addEventListener(
    "wheel",
    (event) => {
      if (event.metaKey) {
        return;
      }
      event.preventDefault();
      if (touch.active() || gesturing) {
        return;
      }
      stage.removeAttribute("data-pointing");
      const now = performance.now();
      let unit = 1;
      if (event.deltaMode === 1) {
        unit = 16;
      } else if (event.deltaMode === 2) {
        unit = stage.clientHeight;
      }
      const dx = event.deltaX * unit;
      const dy = event.deltaY * unit;
      interrupt();
      if (event.ctrlKey) {
        const value = magnify(
          dy * (1 + 1.4 * Math.exp(-Math.abs(dy) / 18)),
          now
        );
        if (value) {
          camera.zoom(
            Math.exp(-value * 0.001_65),
            event.clientX,
            event.clientY
          );
        }
        return;
      }
      if (Math.abs(dx) > Math.abs(dy) * 1.35) {
        camera.pan(-horizontal(dx, now) * 0.63, 0);
        return;
      }
      camera.wheel(vertical(dy, now));
    },
    { passive: false, signal }
  );
  stage.addEventListener(
    "pointerover",
    (event) => {
      if (
        event.pointerType === "mouse" &&
        stage.hasAttribute("data-pointing") &&
        event.target instanceof Element
      ) {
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
    } else if (m.dialog) {
      send(Message.DismissedDialog());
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
        m.dialog ||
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
        PageUp: () => camera.step(-1),
        PageDown: () => camera.step(1),
        Home: camera.reset,
        "+": () => camera.zoom(1.3),
        "=": () => camera.zoom(1.3),
        "-": () => camera.zoom(1 / 1.3),
        "?": () => send(Message.OpenedDialog({ dialog: "Guide" })),
      };
      if (Object.hasOwn(keys, event.key)) {
        event.preventDefault();
        interrupt();
        keys[event.key]?.();
      }
    },
    { signal }
  );
}
