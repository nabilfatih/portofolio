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
  const neck = find(root, ".neck");
  const face = paint(root, "features");
  const jaw = paint(root, "portrait");
  const fringe = find(root, ".hairline");
  const limbs = find(root, ".sleeves");
  const chair = paint(root, "seat");
  const legs = find(root, ".stride");
  const hips = find(root, ".hips");
  const farLeg = find(root, ".far-step");
  const nearLeg = find(root, ".near-step");
  const farCalf = paint(root, "farCalf");
  const nearCalf = paint(root, "nearCalf");
  const jacket = paint(root, "jacket");
  const blanket = paint(root, "duvet");
  const tucked = paint(root, "tucked");
  const pillow = paint(root, "pillows");
  const fold = paint(root, "lip");
  const hand = paint(root, "restHand");
  const cushion = paint(root, "cushion");
  const shadow = paint(root, "shadow");
  const headphones = paint(root, "cans");
  const upper = find(root, ".near-arm");
  const lowerArm = find(root, ".elbow");
  const farArm = find(root, ".far-arm");
  const farElbow = find(root, ".far-elbow");
  const nearWrist = paint(root, "nearHand");
  const farWrist = paint(root, "farHand");
  const forearm = paint(root, "farForearm");

  let elapsed = 0;
  let target = 0;
  let animation = 0;
  let last = 0;
  let direction = 1;
  function show(t: number) {
    const p = poseAt(t, direction);
    const {
      x,
      y,
      tilt,
      size,
      width,
      step,
      sway,
      stride,
      turn,
      swing,
      sit,
      nod,
      brace,
      pushOff,
      balance,
      returning,
      reach,
      lower,
      tuck,
      settle,
    } = p;
    const transform = `translate3d(${(x - 946) / 24}%,${(y - 420) / 13.2}%,0) rotate(${tilt}deg) scale(${size * width},${size})`;
    person.style.transform = transform;
    limbs.style.transform = transform;
    // The bridge of the nose describes a wider arc than the jaw and ears.
    // Keep the head balanced over the neck as the shoulders rotate away.
    const facing = direction * turn;
    const chestTurn = facing * lower;
    chest.style.transform = `translateX(${(chestTurn * 23 + swing * 5) / 6.4}%) scaleX(${1 - Math.abs(chestTurn) * 0.12}) skewY(${swing * -1.7}deg)`;
    const lean = nod * -3.4 - brace * 3.2 - 12 * pushOff - 2 * balance;
    const roll =
      lean + 2.4 * facing - tilt * (turn * 0.79 + brace * 0.37) - swing * 0.84;
    const glance = facing * (returning * -14 + 31) + step * 1.4;
    const flex = nod * 6 + settle * 3.8 + brace * 4 + 8 * pushOff;
    neck.style.transform = `translate3d(${(facing * 12 - 10 * pushOff + brace * (5 - returning * 9)) / 24}%,${flex / 13.2}%,0) scaleX(${(1 - turn * 0.065) / width}) rotate(${roll}deg)`;
    jaw.style.transform = `translateX(${(100 * glance * 0.38) / shapes.portrait[2]}%) scaleX(${1 - turn * 0.055})`;
    face.style.transform = `translate(${(100 * glance) / shapes.features[2]}%,${((nod * 4 + brace * 2 + 5 * pushOff) * 100) / shapes.features[3]}%) scaleX(${1 - turn * 0.176})`;
    fringe.style.translate = `${(glance * 0.7) / 24}% ${-0.28 * turn - swing * 0.086}%`;

    strideFrame(p, transform);
    limbs.style.zIndex = t < clearDesk ? "6" : "2";
    jacket.style.opacity = String(smooth((t - 0.115) / 0.06));
    legs.style.opacity = String(smooth((t - 0.13) / 0.05));
    shadow.style.opacity = String(1 - reach);
    const rollBack = smooth((t - 0.085) / 0.192);
    chair.style.transform = `translate3d(${-rollBack * 23}%,${rollBack * 3}%,0) rotate(${-rollBack * 4 + 0.7 * Math.sin(rollBack * Math.PI)}deg)`;
    headphones.style.transform = `translate(${chestTurn * 6.6 - swing * 1.47}%,${tuck * 9 + Math.abs(sway) * 0.87 + nod * 1.8}%) rotate(${-sway * 2.3 + brace * 2.6}deg)`;

    // The near arm reaches to support the trunk, the far hand gathers
    // the cover. Each elbow carries its wrist as one connected segment.
    const counter = 10 * swing + 2.6 * step;
    farArm.style.scale = `1 ${1 + stride * (0.14 - returning * 0.055)}`;
    upper.style.scale = `1 ${1 - 0.11 * stride + 0.04 * returning * stride}`;
    upper.style.translate = `${(-sway * 5 - 2 * turn) / 24}% ${(-sway * 4 + 8 * pushOff) / 13.2}%`;
    farArm.style.translate = `${(sway * 4 + 5 * turn) / 24}% ${(sway * 4 + 4 * turn) / 13.2}%`;
    const relax = 0.5 - 0.5 * Math.cos(Math.PI * lower);
    upper.style.rotate = `${-7.5 * reach + 14.4 * relax - counter - 25 * brace - 8 * pushOff - 6 * tuck}deg`;
    lowerArm.style.scale = `${1 - 0.05 * stride} 1`;
    lowerArm.style.rotate = `${9 * nod + 17 * reach - 103 * lower + 5 * step - (19 - 23 * returning) * stride + 21 * brace + 34 * tuck + 13 * pushOff}deg`;
    nearWrist.style.rotate = `${-3 * reach + 7 * lower + 5 * swing - 19 * brace + 8 * pushOff}deg`;
    farArm.style.rotate = `${-12 * reach - 13 * lower + counter - 31 * tuck - 11 * brace}deg`;
    farElbow.style.rotate = `${-5 * reach + 6 * stride - 9 * swing + 10 * returning * brace - 22 * sit}deg`;
    farWrist.style.scale = `${1 - 0.13 * stride} ${1 - 0.06 * stride}`;
    nearWrist.style.scale = `${1 - 0.24 * stride} ${1 - 0.16 * stride}`;
    farWrist.style.rotate = `${6 * reach - 54 * lower + 34 * tuck + 7 * step}deg`;
    const extension = 0.98 * lower + 0.15 * stride - 0.24 * tuck;
    forearm.style.scale = `1 ${1 + extension}`;
    farWrist.style.translate = `0 ${(95 * extension * 100) / shapes.farHand[3]}%`;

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
    farLeg.style.rotate = `${p.step * -14 + 5 * p.sit}deg`;
    nearLeg.style.rotate = `${p.step * 14 + 11 * p.sit}deg`;
    farCalf.style.rotate = `${p.farKnee}deg`;
    nearCalf.style.rotate = `${p.nearKnee}deg`;
  }

  const tick = (time: number) => {
    const delta = last ? clamp(time - last, 0, 150) : 16;
    last = time;
    const travel = target ? 1 : -1;
    // Integrate the change of direction over the frame. Sampling the
    // end velocity instead would overshoot differently on slower phones.
    const impulse = (direction - travel) * (1 - Math.exp(-delta / 71));
    const distance = delta * travel + impulse * 71;
    direction -= impulse;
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
        show(target);
      } else if (!animation) {
        direction = asleep ? 1 : -1;
        animation = requestAnimationFrame(tick);
      }
    },
    close: stop,
  };
}
