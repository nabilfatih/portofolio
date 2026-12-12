import { arm } from "./arms.ts";
import type { Camera } from "./camera.ts";
import { home, interpolate, mix, views } from "./camera.ts";
import { find, paint } from "./elements.ts";
import { shapes } from "./layout.ts";
import { clearDesk, fromBedMs, poseAt, toBedMs } from "./pose.ts";
import { clamp, smooth } from "./weather.ts";

export function sleepingCamera(
  t: number,
  aspect: number,
  direction = 1
): Camera {
  const path = interpolate(home, views.bed, smooth((t - 0.18) / 0.76));
  const { x, y, lift, sway, stride } = poseAt(t, direction);
  const portrait = smooth((1.38 - aspect) / 0.63);
  const track = smooth((t - 0.09) / 0.22);
  const rest = smooth((t - 0.72) / 0.27);
  // Keep the eye line up in both orientations while he crosses the room.
  // Pushing in toward the pillow too early cuts off the rising silhouette.
  return {
    x: mix(
      path.x,
      mix(home.x, x - 27 * track + 37 * direction * stride - 3 * sway, track),
      portrait
    ),
    y: mix(home.y, y + lift + 92 - 65 * rest, track),
    zoom: mix(path.zoom, 1 + 0.38 * smooth((t - 0.58) / 0.42), portrait),
  };
}

export function bedMotion(
  root: HTMLElement,
  frame: (time: number, direction: number) => void
) {
  const person = find(root, ".actor");
  const chest = paint(root, "body");
  const placket = paint(root, "placket");
  const neck = find(root, ".neck");
  const face = paint(root, "features");
  const jaw = paint(root, "portrait");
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
  let animation = 0;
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
      standing,
      facing,
      step,
      sway,
      turn,
      swing,
      sit,
      nod,
      brace,
      pushOff,
      balance,
      returning,
      reach,
      tuck,
      settle,
    } = p;
    const transform = `translate3d(${(x - 946) / 24}%,${(y - 420) / 13.2}%,0) rotate(${tilt}deg) scale(${size})`;
    person.style.transform = transform;
    collar.style.transform = transform;
    collar.style.zIndex = t < clearDesk ? "6" : "2";
    // The bridge of the nose describes a wider arc than the jaw and ears.
    // Keep the head balanced over the neck as the shoulders rotate away.
    const upright = smooth((t - 0.123) / 0.181);
    const chestTurn = facing * upright;
    const seam = chestTurn * 31 - swing * 6;
    placket.style.transform = `translateX(${(100 * seam) / shapes.placket[2]}%) skewY(${swing * -1.3}deg)`;
    // A sewn pocket wraps around the side seam as it nears the silhouette.
    const wrap = Math.max(0, chestTurn);
    pocket.style.transform = `translateX(${(100 * (seam * 0.92 - 3 * wrap)) / shapes.pocket[2]}%) scaleX(${1 - 0.55 * wrap}) skewY(${-4 * chestTurn - swing * 1.3}deg)`;
    chest.style.transform = `skewX(${swing * 0.96}deg)`;
    const lean = nod * -2.4 - brace * 2.5 - 8 * pushOff - 1.75 * balance;
    const roll =
      lean - 1.4 * facing - tilt * (turn * 0.79 + brace * 0.37) - swing * 0.84;
    const glance = facing * (43 - returning * 19) + step * 1.3;
    const flex =
      nod * 6 + settle * 3.8 + brace * 4 + 8 * pushOff - 2 * standing;
    // The chin rests 16 units below the neck pivot and 56 below the
    // pivot of the face. Cancel its sideways drift as the face turns.
    const headSize = 1 - 0.172 * standing;
    const skew = facing * 4.7;
    const jawShift = 0.37 * glance;
    const radians = Math.PI / 180;
    const chin = jawShift + 56 * Math.tan(skew * radians);
    const neckX =
      seam -
      headSize *
        (chin * Math.cos(roll * radians) - 16 * Math.sin(roll * radians));
    neck.style.transform = `translate3d(${neckX / 24}%,${flex / 13.2}%,0) scale(${headSize}) rotate(${roll}deg)`;
    jaw.style.transform = `translateX(${(100 * jawShift) / shapes.portrait[2]}%) skewX(${skew}deg) scaleX(${1 - turn * 0.046})`;
    face.style.transform = `translate(${(100 * glance) / shapes.features[2]}%,${((nod * 4 + brace * 2 + 5 * pushOff) * 100) / shapes.features[3]}%) scaleX(${1 - turn * 0.176})`;
    fringe.style.translate = `${(glance * 0.59) / 24}% ${-0.28 * turn - swing * 0.086}%`;

    strideFrame(p, transform);
    leftArm(t, p, transform);
    rightArm(t, p, transform);
    legs.style.opacity = String(smooth((t - 0.13) / 0.05));
    shadow.style.opacity = String(1 - reach);
    const rollBack = smooth((t - 0.085) / 0.192);
    chair.style.transform = `translate3d(${-rollBack * 23}%,${rollBack * 3}%,0) rotate(${-rollBack * 4 + 0.7 * Math.sin(rollBack * Math.PI)}deg)`;
    headphones.style.transform = `translate(${(100 * seam) / shapes.cans[2]}%,${tuck * 6 + Math.abs(sway) * 1.3 + nod * 2.3}%) rotate(${-sway * 1.65 + brace * 2.2}deg)`;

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
    const delta = last ? clamp(time - last, 0, 150) : 16;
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
      animation = 0;
      last = 0;
    } else {
      animation = requestAnimationFrame(tick);
    }
    show(elapsed);
  };

  function stop() {
    cancelAnimationFrame(animation);
    animation = 0;
    last = 0;
  }

  return {
    run: (enabled: boolean) => {
      if (!enabled) {
        stop();
      } else if (!animation && elapsed !== target) {
        animation = requestAnimationFrame(tick);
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
      } else if (!animation) {
        // Take ownership of the wrists before the first frame. Otherwise
        // waking re-enables the keyboard animation for one refresh.
        root.setAttribute("data-walking", "");
        direction = asleep ? 1 : -1;
        velocity = direction;
        animation = requestAnimationFrame(tick);
      }
    },
    close: stop,
  };
}
