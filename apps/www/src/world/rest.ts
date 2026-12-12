import { arm } from "./arms.ts";
import type { Camera } from "./camera.ts";
import { home, interpolate, mix } from "./camera.ts";
import { find, paint } from "./elements.ts";
import type { Frame } from "./frames.ts";
import { shapes } from "./layout.ts";
import { clearDesk, fromBedMs, poseAt, toBedMs } from "./pose.ts";
import { clamp, smooth } from "./weather.ts";

// The camera tracks the crossing, never the head, footfalls or pillow.
// A wide screen already sees most of the bed. On a phone, follow the aisle
// first, leaving room to turn and lie down without a second change of lens.
function crossing(t: number, span: number) {
  const close = smooth((1750 - span) / 1080);
  const aisle = smooth((t - 0.145) / 0.53);
  const mattress = smooth((t - 0.55) / 0.397);
  return mix(smooth((t - 0.15) / 0.79), aisle * 0.68 + mattress * 0.32, close);
}

export function sleepingCamera(
  t: number,
  span: number,
  entry: Camera = home,
  from = 0,
  toBed = true
): Camera {
  const destination = toBed
    ? { x: 960 + clamp(1154 - span / 2.26, 0, 789), y: 572, zoom: 1.13 }
    : home;
  const start = crossing(from, span);
  const remaining = Number(toBed) - start;
  const duration = Number(toBed) - from;
  // A reversal keeps the frame the visitor last saw. If already in the
  // terminal hold, finish the remaining manual offset over that hold.
  const fraction = duration ? clamp((t - from) / duration) : 1;
  const progress =
    Math.abs(remaining) > 0.001
      ? clamp((crossing(t, span) - start) / remaining)
      : smooth(fraction);
  const view = interpolate(entry, destination, progress);
  if (entry.zoom <= 1.2) {
    return view;
  }
  // Release a close-up before the character stands fully upright. Do not
  // race back to the chair and then retrace the same pan to the pillow.
  const open = smooth(fraction / 0.48);
  return {
    ...view,
    y: mix(entry.y, destination.y, open),
    zoom: mix(entry.zoom, destination.zoom, open),
  };
}

export function bedMotion(
  root: HTMLElement,
  animation: Frame,
  frame: (time: number, direction: number) => void
) {
  const person = find(root, ".actor");
  const chest = paint(root, "body");
  const placket = paint(root, "placket");
  const neck = find(root, ".neck");
  const fringe = find(root, ".hairline");
  const leftArm = arm(root, false);
  const rightArm = arm(root, true);
  const chair = paint(root, "seat");
  const legs = find(root, ".stride");
  const hips = find(root, ".hips");
  const farLeg = find(root, ".far-step");
  const nearLeg = find(root, ".near-step");
  const farCalf = paint(root, "farCalf");
  const nearCalf = paint(root, "nearCalf");
  const pocket = paint(root, "pocket");
  const blanket = paint(root, "duvet");
  const tucked = paint(root, "tucked");
  const pillow = paint(root, "pillows");
  const fold = paint(root, "lip");
  const hand = paint(root, "restHand");
  const cushion = paint(root, "cushion");
  const shadow = paint(root, "shadow");
  const collar = find(root, ".collar");
  const headphones = paint(root, "cans");
  let elapsed = 0;
  let target = 0;
  let last = 0;
  let direction = 1;
  let velocity = 1;
  function show(t: number) {
    const p = poseAt(t, direction);
    const {
      x,
      y,
      tilt,
      size,
      facing,
      sway,
      turn,
      swing,
      sit,
      nod,
      brace,
      pushOff,
      balance,
      reach,
      tuck,
      settle,
    } = p;
    const transform = `translate3d(${(x - 946) / 24}%,${(y - 420) / 13.2}%,0) rotate(${tilt}deg) scale(${size})`;
    person.style.transform = transform;
    collar.style.transform = transform;
    collar.style.zIndex = t < clearDesk ? "6" : "2";
    // The whole skeleton shares one projection. The neck turns about
    // the centre of the collar, irrespective of how far away the bed is.
    const chestTurn = facing * smooth((t - 0.123) / 0.181);
    const seam = chestTurn * 12 - swing * 2;
    placket.style.transform = `translateX(${(100 * seam) / shapes.placket[2]}%) rotate(${-swing * 0.36}deg)`;
    const wrap = Math.max(0, chestTurn);
    pocket.style.transform = `translateX(${(100 * (seam * 0.72 - 5 * wrap)) / shapes.pocket[2]}%) scaleX(${1 - 0.27 * wrap}) skewY(${-3 * chestTurn - swing}deg)`;
    chest.style.transform = `skewX(${swing * 0.34}deg)`;
    const lean = nod * -1.6 - brace * 1.4 - 3.5 * pushOff - 0.8 * balance;
    const roll = lean - tilt * (turn * 0.78 + brace * 0.18) - swing * 0.42;
    const flex = nod * 4 + settle * 3.8 + brace * 2 + 5 * pushOff;
    // The full face and hair share a pivot above the collar. Only the
    // pupils track the destination. Keep the jaw and eye spacing rigid.
    neck.style.transform = `translate3d(${seam / 24}%,${flex / 13.2}%,0) rotate(${roll}deg)`;
    fringe.style.translate = `${swing * -0.035}% ${-0.09 * turn - swing * 0.036}%`;

    strideFrame(p, transform);
    leftArm(t, p, transform);
    rightArm(t, p, transform);
    legs.style.opacity = String(smooth((t - 0.13) / 0.05));
    shadow.style.opacity = String(1 - reach);
    const rollBack = smooth((t - 0.085) / 0.192);
    chair.style.transform = `translate3d(${-rollBack * 23}%,${rollBack * 3}%,0) rotate(${-rollBack * 4 + 0.7 * Math.sin(rollBack * Math.PI)}deg)`;
    headphones.style.transform = `translate(${(100 * seam) / shapes.cans[2]}%,${tuck * 3 + sway * 0.68 + nod * 1.4}%) rotate(${-sway * 0.85 + brace * 1.25}deg)`;

    const push = Math.sin(settle * Math.PI) * 0.05;
    const knees = smooth((t - 0.655) / 0.16);
    blanket.style.transform = `translateY(${-settle * 1.8}%) scaleY(${1 + settle * 0.077 + push + 0.045 * sit})`;
    const rest = smooth((t - 0.831) / 0.116);
    hand.style.opacity = String(smooth(rest / 0.29));
    hand.style.transform = `translate(${-46 * (1 - rest) + 2.8 * rest}%,${18 * (1 - rest) + 2.5 * Math.sin(rest * Math.PI) - 9 * rest}%) rotate(${(1 - rest) * 9}deg)`;
    const sink = smooth((t - 0.913) / 0.051);
    const weight = sink + Math.sin(sink * Math.PI) * 0.39;
    pillow.style.transform = `scale(${1 + 0.036 * weight},${1 - 0.104 * weight})`;
    cushion.style.opacity = String(sink);
    fold.style.opacity = String(sink);
    fold.style.scale = `1 ${0.4 + weight * 0.6}`;
    tucked.style.opacity = String(smooth((knees - 0.018) / 0.36));
    tucked.style.transform = `scaleY(${0.23 + 0.31 * knees + 0.46 * settle + push})`;
    frame(t, direction);
  }

  function strideFrame(p: ReturnType<typeof poseAt>, transform: string) {
    legs.style.transform = transform;
    hips.style.rotate = `${p.hipAngle}deg`;
    hips.style.scale = `0.93 ${p.legProjection}`;
    farLeg.style.rotate = `${p.farThigh}deg`;
    nearLeg.style.rotate = `${p.nearThigh}deg`;
    farCalf.style.rotate = `${p.farKnee}deg`;
    nearCalf.style.rotate = `${p.nearKnee}deg`;
  }

  const tick = (time: number) => {
    // A long frame must not skip the weight transfer or the handoff at
    // the desk. Resume with at most the same step as the camera.
    const delta = last ? clamp(time - last, 0, 40) : 16;
    last = time;
    const travel = target ? 1 : -1;
    // Integrate the change of direction over the frame. Sampling the
    // end velocity instead would overshoot differently on slower phones.
    const impulse = (velocity - travel) * (1 - Math.exp(-delta / 71));
    const distance = delta * travel + impulse * 71;
    velocity -= impulse;
    // On a second tap the feet brake first. The shoulders and face turn
    // through the centre with a short follow-through of their own.
    direction = mix(direction, velocity, 1 - Math.exp(-delta / 94));
    elapsed = clamp(elapsed + distance / (target ? toBedMs : fromBedMs));
    if (Math.abs(target - elapsed) < 0.0001) {
      elapsed = target;
      last = 0;
    } else {
      animation.request(tick);
    }
    show(elapsed);
  };

  function stop() {
    animation.cancel();
    last = 0;
  }

  return {
    run: (enabled: boolean) => {
      if (!enabled) {
        stop();
      } else if (!animation.scheduled && elapsed !== target) {
        animation.request(tick);
      }
    },
    move: (asleep: boolean, reduced: boolean) => {
      target = asleep ? 1 : 0;
      if (reduced) {
        stop();
        elapsed = target;
        direction = asleep ? 1 : -1;
        velocity = direction;
        show(target);
      } else if (!animation.scheduled) {
        // Take ownership of the wrists before the first frame. Otherwise
        // waking re-enables the keyboard animation for one refresh.
        root.setAttribute("data-walking", "");
        direction = asleep ? 1 : -1;
        velocity = direction;
        animation.request(tick);
      }
    },
    close: stop,
  };
}
