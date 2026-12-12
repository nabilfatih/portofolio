import type { Camera } from "./camera.ts";
import { home, interpolate, mix, views } from "./camera.ts";
import { find, paint } from "./elements.ts";
import { clamp, smooth } from "./weather.ts";

interface Pose {
  readonly size: number;
  readonly t: number;
  readonly tilt: number;
  readonly x: number;
  readonly y: number;
}

// The root joint is the middle of the face. Both directions use the same
// track. Moving backwards halfway through a step preserves the current pose.
const poses: readonly Pose[] = [
  { t: 0, x: 946, y: 420, size: 1, tilt: 0 },
  { t: 0.09, x: 932, y: 431, size: 1, tilt: -4 },
  { t: 0.21, x: 995, y: 343, size: 0.82, tilt: -4 },
  { t: 0.33, x: 1132, y: 326, size: 0.69, tilt: 1 },
  { t: 0.4, x: 1248, y: 311, size: 0.65, tilt: 5 },
  { t: 0.48, x: 1358, y: 265, size: 0.61, tilt: 6 },
  { t: 0.59, x: 1499, y: 269, size: 0.55, tilt: 6 },
  { t: 0.72, x: 1553, y: 460, size: 0.5, tilt: 0 },
  { t: 0.91, x: 1756, y: 623, size: 0.48, tilt: 70 },
  { t: 0.958, x: 1770, y: 646, size: 0.47, tilt: 79 },
  { t: 1, x: 1773, y: 639, size: 0.47, tilt: 77 },
];

export function poseAt(t: number) {
  const [start] = poses;
  const end = poses.at(-1);
  if (!(start && end)) {
    throw new Error("Missing endpoints");
  }
  const i = poses.findIndex((p) => p.t > t);
  const a = i === -1 ? end : (poses[i - 1] ?? start);
  const b = poses[i] ?? end;
  const ratio = a === b ? 0 : clamp((t - a.t) / (b.t - a.t));
  const walking = t > 0.21 && t < 0.59;
  const step = Math.sin(clamp((t - 0.21) / 0.38) * Math.PI * 4);
  const blend = walking ? ratio : smooth(ratio);
  const tilt = mix(a.tilt, b.tilt, blend) + step * 1.6;
  // The knees lift toward the camera on the turn and relax under the sheet.
  const bend = 34 * smooth((t - 0.58) / 0.17) - 15 * smooth((t - 0.82) / 0.15);
  return {
    x: mix(a.x, b.x, blend),
    y: mix(a.y, b.y, blend) - Math.abs(step) * 9,
    tilt,
    hipAngle: (78 - tilt) * smooth((t - 0.58) / 0.24),
    legProjection: Math.cos((bend * Math.PI) / 180),
    size: mix(a.size, b.size, blend),
    step,
    reach: smooth((t - 0.018) / 0.148),
    lower: smooth((t - 0.174) / 0.11),
    tuck: smooth((t - 0.61) / 0.16),
    settle: smooth((t - 0.79) / 0.16),
  };
}

export function sleepingCamera(t: number, aspect: number): Camera {
  const path = interpolate(home, views.bed, smooth((t - 0.18) / 0.76));
  const { x, y } = poseAt(t);
  const portrait = smooth((1.38 - aspect) / 0.63);
  const track = smooth((t - 0.08) / 0.18);
  const rest = smooth((t - 0.72) / 0.27);
  // Keep the eye line up in both orientations while he crosses the room.
  // Pushing in toward the pillow too early cuts off the rising silhouette.
  return {
    x: mix(path.x, mix(home.x, x - 37 * track, track), portrait),
    y: mix(home.y, y + 107 - 80 * rest, track),
    zoom: mix(path.zoom, 1 + 0.38 * smooth((t - 0.58) / 0.42), portrait),
  };
}

export function bedMotion(root: HTMLElement, frame: (time: number) => void) {
  const person = find(root, ".actor");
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
  function show(t: number) {
    const {
      x,
      y,
      tilt,
      size,
      step,
      hipAngle,
      legProjection,
      reach,
      lower,
      tuck,
      settle,
    } = poseAt(t);
    const transform = `translate3d(${(x - 946) / 24}%,${(y - 420) / 13.2}%,0) rotate(${tilt}deg) scale(${size})`;
    person.style.transform = transform;
    limbs.style.transform = transform;
    // The wrists pass over the rear edge before being lowered behind it.
    limbs.style.zIndex = t < 0.175 ? "6" : "2";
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
    headphones.style.transform = `translateY(${tuck * 12}%)`;
    // Raise the wrists first, then unbend at the elbow once the arms
    // have cleared the tabletop. Shoulder and elbow pivots stay fixed.
    upper.style.rotate = `${-9 * reach + step * 8 + 8 * tuck}deg`;
    lowerArm.style.rotate = `${13 * reach - 82 * lower + 16 * tuck}deg`;
    farArm.style.rotate = `${-12 * reach - step * 10 - 41 * tuck}deg`;
    farWrist.style.rotate = `${5 * reach - 66 * lower + 40 * tuck}deg`;
    // The wrist sits at (702, 731). Its distance from the elbow grows
    // by 90 scene units per unit of foreshortening.
    const extension = 1.62 * lower;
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
    const delta = last ? Math.min(time - last, 48) : 16;
    last = time;
    const step = delta / 2670;
    elapsed += clamp(target - elapsed, -step, step);
    if (Math.abs(target - elapsed) < 0.0001) {
      elapsed = target;
      animation = 0;
      last = 0;
    } else {
      animation = requestAnimationFrame(tick);
    }
    show(elapsed);
  };

  return {
    move: (asleep: boolean, reduced: boolean) => {
      target = asleep ? 1 : 0;
      if (reduced) {
        cancelAnimationFrame(animation);
        animation = 0;
        last = 0;
        elapsed = target;
        show(target);
      } else if (!animation) {
        animation = requestAnimationFrame(tick);
      }
    },
    close: () => cancelAnimationFrame(animation),
  };
}
