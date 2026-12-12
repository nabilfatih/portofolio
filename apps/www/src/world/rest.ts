import type { Camera } from "./camera.ts";
import { home, interpolate, mix, views } from "./camera.ts";
import { find, paint } from "./elements.ts";
import { shapes } from "./layout.ts";
import { clearDesk, fromBedMs, poseAt, toBedMs } from "./pose.ts";
import { clamp, smooth } from "./weather.ts";

export function sleepingCamera(t: number, aspect: number): Camera {
  const path = interpolate(home, views.bed, smooth((t - 0.18) / 0.76));
  const { x, y, lift, sway } = poseAt(t);
  const portrait = smooth((1.38 - aspect) / 0.63);
  const track = smooth((t - 0.09) / 0.22);
  const rest = smooth((t - 0.72) / 0.27);
  // Keep the eye line up in both orientations while he crosses the room.
  // Pushing in toward the pillow too early cuts off the rising silhouette.
  return {
    x: mix(path.x, mix(home.x, x - 37 * track - 7 * sway, track), portrait),
    y: mix(home.y, y + lift + 92 - 65 * rest, track),
    zoom: mix(path.zoom, 1 + 0.38 * smooth((t - 0.58) / 0.42), portrait),
  };
}

export function bedMotion(root: HTMLElement, frame: (time: number) => void) {
  const person = find(root, ".actor");
  const neck = find(root, ".neck");
  const face = paint(root, "features");
  const limbs = find(root, ".sleeves");
  const chair = paint(root, "seat");
  const stride = find(root, ".stride");
  const hips = find(root, ".hips");
  const farLeg = paint(root, "farLeg");
  const nearLeg = paint(root, "nearLeg");
  const jacket = paint(root, "jacket");
  const blanket = paint(root, "duvet");
  const tucked = paint(root, "tucked");
  const pillow = paint(root, "pillows");
  const fold = paint(root, "lip");
  const cushion = paint(root, "cushion");
  const shadow = paint(root, "shadow");
  const headphones = paint(root, "cans");
  const upper = find(root, ".near-arm");
  const lowerArm = find(root, ".elbow");
  const farArm = find(root, ".far-arm");
  const farWrist = paint(root, "farHand");
  const forearm = paint(root, "farForearm");

  let elapsed = 0;
  let target = 0;
  let animation = 0;
  let last = 0;
  let direction = 1;
  function show(t: number) {
    const {
      x,
      y,
      tilt,
      size,
      step,
      width,
      sway,
      stride: walking,
      brace,
      turn,
      nod,
      hipAngle,
      legProjection,
      reach,
      lower,
      tuck,
      settle,
    } = poseAt(t);
    const transform = `translate3d(${(x - 946) / 24}%,${(y - 420) / 13.2}%,0) rotate(${tilt}deg) scale(${size * width},${size})`;
    person.style.transform = transform;
    limbs.style.transform = transform;
    // Eyes lead the shoulders. The neck flexes into the push off the desk
    // and holds the head level through the small oscillations of each step.
    const facing = turn * direction;
    const returning = (1 - direction) * 0.5;
    const roll =
      2.45 * facing -
      tilt * (turn * 0.68 + brace * 0.4) -
      nod * 2.9 -
      step * 0.7 -
      5.9 * returning * brace;
    neck.style.transform = `translate3d(${(facing * (9 + walking * 7) + brace * (6 - returning * 12)) / 24}%,${(nod * 8 + settle * 9 + 6 * returning * brace) / 13.2}%,0) scaleX(${1 / width}) rotate(${roll}deg)`;
    const glance = facing * (9.86 + walking * (direction > 0 ? 3.77 : 0));
    face.style.translate = `${(100 * glance) / shapes.features[2]}% ${(296 * nod) / shapes.features[3]}%`;
    // The wrists pass over the rear edge before being lowered behind it.
    limbs.style.zIndex = t < clearDesk ? "6" : "2";
    jacket.style.opacity = String(smooth((t - 0.115) / 0.06));
    // The aisle runs behind the mattress. Pivot at the hips to swing
    // both feet up as the weight transfers from the floor to the bed.
    stride.style.transform = transform;
    stride.style.opacity = String(smooth((t - 0.13) / 0.05));
    hips.style.rotate = `${hipAngle}deg`;
    hips.style.scale = `1 ${legProjection}`;
    farLeg.style.rotate = `${step * -12}deg`;
    nearLeg.style.rotate = `${step * 12}deg`;
    shadow.style.opacity = String(1 - reach);
    chair.style.transform = `translate3d(${-reach * 23}%,${reach * 3}%,0) rotate(${-reach * 4}deg)`;
    headphones.style.transform = `translate(${-sway * 1.35}%,${tuck * 12 + Math.abs(sway) * 0.88}%) rotate(${-sway * 2}deg)`;
    // Raise the wrists first, then unbend at the elbow once the arms
    // have cleared the tabletop. Shoulder and elbow pivots stay fixed.
    upper.style.rotate = `${-9 * reach + sway * 13 + 8 * tuck - (17 + 8 * returning) * brace}deg`;
    lowerArm.style.scale = `${1 - 0.088 * walking} 1`;
    lowerArm.style.rotate = `${11 * nod + 15 * reach - 84 * lower + 16 * tuck - 9 * brace + (2.6 * step - 3.1 * returning) * walking}deg`;
    farArm.style.rotate = `${-12 * reach - sway * 11 - 41 * tuck - (4 - 12 * returning) * brace}deg`;
    farWrist.style.rotate = `${5 * reach - 66 * lower + 40 * tuck + 5.3 * step}deg`;
    // The wrist sits at (702, 731). Its distance from the elbow grows
    // by 90 scene units per unit of foreshortening.
    const extension = 1.62 * lower + 0.19 * walking;
    forearm.style.scale = `1 ${1 + extension}`;
    farWrist.style.translate = `0 ${(90 * extension * 100) / 112}%`;
    const push = Math.sin(settle * Math.PI) * 0.066;
    blanket.style.transform = `translateY(${-settle * 2}%) scaleY(${1 + settle * 0.095 + push})`;
    const sink = smooth((t - 0.88) / 0.08);
    const weight = sink + Math.sin(sink * Math.PI) * 0.45;
    pillow.style.transform = `scale(${1 + 0.026 * weight},${1 - 0.11 * weight})`;
    cushion.style.opacity = String(sink);
    fold.style.opacity = String(sink);
    fold.style.scale = `1 ${0.25 + weight * 0.75}`;
    tucked.style.opacity = String(smooth((settle - 0.02) / 0.29));
    tucked.style.transform = `scaleY(${0.25 + 0.75 * settle + push})`;
    frame(t);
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
