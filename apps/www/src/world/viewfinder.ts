import type { Camera, Departure } from "./camera.ts";
import {
  contain,
  depth,
  home,
  mix,
  nearestStop,
  scan,
  stops,
  travel,
} from "./camera.ts";
import type { StudioFrames } from "./frames.ts";
import type { Contact, Point } from "./inertia.ts";
import { glide, projectMotion, underFingers } from "./inertia.ts";
import { clamp } from "./weather.ts";

export function viewfinder(
  parent: HTMLElement,
  viewport: HTMLElement,
  frames: StudioFrames
) {
  const { lens: frame, coast: coasting } = frames;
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
  let zooming = false;
  let w = 0;
  let h = 0;
  let base = 1;
  let position = 0;
  let last = 0;
  const frequency = 0.018;
  let velocity = { x: 0, y: 0, zoom: 0 };
  let touring = true;
  let stepping = false;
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
    zooming = false;
    frame.cancel();
    coasting.cancel();
    last = 0;
    velocity = { x: 0, y: 0, zoom: 0 };
  }

  function tick(time: number) {
    const elapsed = last ? clamp(time - last, 0, 40) : 12;
    last = time;
    const motion = projectMotion(actual, velocity, current, elapsed, frequency);
    actual = contain(motion.view, w, h, base);
    velocity = motion.speed;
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
      Math.hypot(velocity.x, velocity.y, velocity.zoom * 100) < 0.01;
    if (close) {
      actual = current;
      driftX = aimX;
      driftY = aimY;
      stop();
    } else {
      frame.request(tick);
    }
    draw();
    if (close) {
      caption(viewport.querySelector(".hit:focus-visible, .hit:hover"));
    }
  }

  function place(destination: Camera) {
    zooming = false;
    desired = destination;
    current = contain(desired, w, h, base);
    const moved =
      current.zoom > 1.01 ||
      Math.abs(current.x - 960) + Math.abs(current.y - 540) > 16;
    // The explore prompt is a first-use hint. Do not flip the label every
    // time a back-and-forth zoom crosses the home scale.
    if (moved && !parent.hasAttribute("data-moved")) {
      parent.setAttribute("data-moved", "");
    }
    if (moved && !viewport.hasAttribute("data-developed")) {
      viewport.setAttribute("data-extended", "");
    }
  }

  function go(destination: Camera, instant = false) {
    coasting.cancel();
    place(destination);
    if (instant || fixed) {
      stop();
      actual = current;
      draw();
    } else if (!frame.scheduled) {
      frame.request(tick);
    }
  }

  function grab() {
    // When a finger catches a moving camera the measured view is the new
    // origin. Do not jump ahead to the last wheel or keyboard destination.
    if (
      frame.scheduled &&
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

  function beginScan(sign: number) {
    if (!touring || stepping) {
      position = nearestStop(actual);
      departure = { stop: position, view: actual };
      touring = true;
      stepping = false;
    }
    if ((position === stops && sign > 0) || (position === 0 && sign < 0)) {
      position = stops - position;
      if (departure?.stop === stops - position) {
        departure = { ...departure, stop: position };
      }
    }
  }

  function scroll(pixels: number, direct = false) {
    if (!pixels) {
      return;
    }
    beginScan(pixels);
    const next = scan(position, pixels, w, h, base, departure, direct);
    ({ position } = next);
    if (departure && Math.abs(position - departure.stop) >= 1) {
      departure = undefined;
    }
    if (direct) {
      place(next.view);
      actual = current;
      draw();
    } else {
      go(next.view);
    }
  }

  function step(sign: number) {
    if (!touring) {
      position = nearestStop(actual);
    }
    const next = sign > 0 ? Math.floor(position) + 1 : Math.ceil(position) - 1;
    position = next;
    if (next > stops) {
      position = 1;
    } else if (next < 0) {
      position = stops - 1;
    }
    touring = true;
    stepping = true;
    departure = undefined;
    go(travel(position, w / base));
  }

  function release(speed: Point, swipe: boolean) {
    if (fixed || Math.hypot(speed.x, speed.y) < 0.065) {
      return;
    }
    let previous = performance.now();
    let vx = swipe ? 0 : clamp(speed.x, -3.3, 3.3);
    let vy = swipe ? clamp(speed.y, -1.45, 1.45) : clamp(speed.y, -3.3, 3.3);
    const coast = (time: number) => {
      const dt = clamp(time - previous, 0, 40);
      previous = time;
      const x = glide(vx, dt);
      const y = glide(vy, dt, swipe ? 114 : undefined);
      vx = x.speed;
      vy = y.speed;
      if (swipe) {
        scroll(-y.distance, true);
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
      if (Math.hypot(vx, vy) > 0.012) {
        coasting.request(coast);
      }
    };
    coasting.request(coast);
  }

  function resize() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    const span = world?.getBoundingClientRect().width;
    if (!(width && height && world && span)) {
      return;
    }
    w = width;
    h = height;
    base = span / 2400;
    world.style.setProperty("--world-unit", `${base}px`);
    place(desired);
    actual = frame.scheduled ? contain(actual, w, h, base) : current;
    draw();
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
    span: () => w / base,
    view: () => actual,
    reset: () => {
      position = 0;
      touring = true;
      stepping = false;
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
      if (fixed || coasting.scheduled || zooming) {
        return;
      }
      aimX = (-x * 2.4) / actual.zoom;
      aimY = (-y * 1.5) / actual.zoom;
      if (!frame.scheduled) {
        frame.request(tick);
      }
    },
    grab,
    release,
    canTour: () => touring || actual.zoom <= 1.07,
    catchGlide: () => {
      if (coasting.scheduled) {
        grab();
      }
    },
    step,
    swipe: (delta: number) => scroll(-delta, true),
    wheel: (pixels: number) => {
      if (!touring && current.zoom > 1.07) {
        go(shiftBy(0, -pixels * 0.63));
      } else {
        scroll(pixels);
      }
    },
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
    zoom: (multiplier: number, x = w / 2, y = h / 2, direct = false) => {
      // Catch an unfinished pan at its displayed position. Subsequent
      // deltas in this pinch keep the accumulated magnification.
      if (!zooming && frame.scheduled) {
        grab();
      }
      touring = false;
      go(
        underFingers(
          current,
          { x, y, radius: 1 },
          { x, y, radius: multiplier },
          w,
          h,
          base
        ),
        direct
      );
      zooming = frame.scheduled;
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
