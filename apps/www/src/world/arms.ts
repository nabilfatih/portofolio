import { mix } from "./camera.ts";
import { find, paint } from "./elements.ts";
import { lens } from "./geometry.ts";
import type { Plate } from "./layout.ts";
import { shapes } from "./layout.ts";
import type { Pose } from "./pose.ts";
import { clearDesk } from "./pose.ts";
import { clamp, smooth } from "./weather.ts";

interface Joint {
  readonly x: number;
  readonly y: number;
}

const rad = Math.PI / 180;
const near = {
  shoulder: { x: 1055, y: 546 },
  elbow: { x: 1094, y: 768 },
  wrist: { x: 922, y: 790 },
};
const far = {
  shoulder: { x: 816, y: 548 },
  elbow: { x: 742, y: 646 },
  wrist: { x: 694, y: 741 },
};

function segment(start: Joint, end: Joint) {
  const x = end.x - start.x;
  const y = end.y - start.y;
  return { length: Math.hypot(x, y), angle: Math.atan2(-x, y) / rad };
}

function endPoint(start: Joint, angle: number, length: number) {
  return {
    x: start.x - Math.sin(angle * rad) * length,
    y: start.y + Math.cos(angle * rad) * length,
  };
}

// A single attachment point in each drawing. The length changes along
// the bone in perspective, leaving the width of the joint independent.
function attach(root: HTMLElement, plate: Plate, pivot: Joint) {
  const node = paint(root, plate);
  const [left, top, w, h] = shapes[plate];
  node.style.transformOrigin = `${(100 * (pivot.x - left)) / w}% ${(100 * (pivot.y - top)) / h}%`;
  return {
    node,
    place(
      at: Joint,
      angle: number,
      breadth: number,
      length: number,
      restAngle = 0
    ) {
      const dx = (100 * (at.x - pivot.x)) / w;
      const dy = (100 * (at.y - pivot.y)) / h;
      node.style.transform = `translate(${dx}%,${dy}%) rotate(${angle}deg) scale(${breadth},${length}) rotate(${-restAngle}deg)`;
    },
  };
}

// The pushing palm stays on the mattress while the pelvis and shoulder
// move past it. Convert that contact to shoulder space and solve the elbow.
function support(p: Pose, shoulder: Joint, upper: number, lower: number) {
  const a = p.tilt * rad;
  const dx = (1652 - p.x) / p.size;
  const dy = (655 - p.y) / p.size;
  const wrist = {
    x: 946 + dx * Math.cos(a) + dy * Math.sin(a),
    y: 420 - dx * Math.sin(a) + dy * Math.cos(a),
  };
  const ray = segment(shoulder, wrist);
  const d = clamp(ray.length, Math.abs(upper - lower) + 1, upper + lower - 1);
  const upperArc = Math.acos(
    clamp((d * d + upper * upper - lower * lower) / (2 * d * upper), -1, 1)
  );
  const lowerArc = Math.acos(
    clamp((d * d + lower * lower - upper * upper) / (2 * d * lower), -1, 1)
  );
  return {
    upper: ray.angle - upperArc / rad,
    lower: ray.angle + lowerArc / rad,
  };
}

function walking(t: number, p: Pose, side: number) {
  // Project the shoulders separately. The one behind the chest is higher
  // and a little smaller. Keep both elbows clear when rolling past a seam.
  const swing = side * p.swing;
  const yaw = (p.facing * 34 - p.swing * 4.8) * rad;
  const span = 144;
  const z = side * span * Math.sin(yaw);
  const projection = lens.focal / (lens.focal + z * p.size);
  const back = side * p.facing;
  const turnOut =
    smooth((p.lower - 0.32) / 0.6) * smooth((1 - p.stride) * 2 + 0.15);
  const release = smooth((p.lower - 0.37) / 0.47) * smooth((0.386 - t) / 0.061);
  const seam = Math.max(
    release * Math.max(0, back),
    turnOut * smooth(1 - Math.abs(back - 0.36) * 2)
  );
  const shoulder = {
    x:
      946 +
      (side * span * Math.cos(yaw) + 10 * p.facing) * projection +
      side * 31 * seam,
    y: 420 + (118 - swing * 5 + side * 5 * p.brace) * projection,
  };
  const upper = (192 - swing * 2) * projection;
  const lower = (166 - 6 * Math.abs(swing)) * projection;
  const pendulum = mix(
    -side * 2.4 + 9.5 * p.facing - 11 * swing,
    -side * 6,
    seam
  );
  const bend = 22 * p.facing + 8.5 * swing - side * 2;
  const weight = side === 1 ? p.brace : p.tuck;
  const contact =
    side === 1
      ? support(p, shoulder, upper, lower)
      : { upper: 4 + 8 * p.sit, lower: -69 - 9 * p.sit };
  const humerus = mix(pendulum, contact.upper, weight);
  const radius = mix(
    pendulum - bend - 3 * side * p.step,
    contact.lower,
    weight
  );
  return {
    shoulder,
    upper,
    lower,
    humerus,
    radius,
    hand: mix(
      radius * 0.53 + 6 * side * p.step + 3 * p.facing,
      side === 1 ? -56 - p.tilt : -61,
      weight
    ),
    breadth: 0.93 * projection,
    back: back > 0.36 && p.lower > 0.92,
  };
}

export function arm(root: HTMLElement, onRight: boolean) {
  const layer = find(root, onRight ? ".near-arm" : ".far-arm");
  const base = onRight ? near : far;
  const top = segment(base.shoulder, base.elbow);
  const bottom = segment(base.elbow, base.wrist);
  const sleeve = attach(
    root,
    onRight ? "nearSleeve" : "farSleeve",
    base.shoulder
  );
  const skin = attach(root, onRight ? "forearm" : "farForearm", base.elbow);
  const fingers = attach(root, onRight ? "nearHand" : "farHand", base.wrist);
  const palm = attach(root, onRight ? "nearPalm" : "farPalm", base.wrist);
  return (t: number, p: Pose, transform: string) => {
    const { reach, nod, lower: open } = p;
    const handoff = walking(t, p, onRight ? 1 : -1);
    const lift = (onRight ? -7.5 : -12) * reach;
    const hinge = onRight ? 9 * nod + 17 * reach : -5 * reach;
    const roll = (onRight ? -3 : 6) * reach;
    const shoulder = {
      x: mix(base.shoulder.x, handoff.shoulder.x, open),
      y: mix(base.shoulder.y, handoff.shoulder.y, open),
    };
    const upper = mix(top.length, handoff.upper, open);
    const lower = mix(bottom.length, handoff.lower, open);
    const width = mix(1, handoff.breadth, open);
    const tilt = mix(top.angle + lift, handoff.humerus, open);
    const bend = mix(bottom.angle + lift + hinge, handoff.radius, open);
    const elbow = endPoint(shoulder, tilt, upper);
    const wrist = endPoint(elbow, bend, lower);
    layer.style.transform = transform;
    const depth = handoff.back ? "-1" : "2";
    layer.style.zIndex = t < clearDesk ? "6" : depth;
    sleeve.place(shoulder, tilt, width, upper / top.length, top.angle);
    skin.place(elbow, bend, width, lower / bottom.length, bottom.angle);
    // Rotate onto the edge of the palm before curling the fingers. Keep a
    // solid silhouette at the wrist throughout the handover in either direction.
    const curl = smooth((open - 0.67) / 0.29);
    fingers.node.style.opacity = String(1 - smooth(2 * curl - 1));
    palm.node.style.opacity = String(smooth(2 * curl));
    const drop = smooth(open / 0.77);
    fingers.place(
      wrist,
      mix(lift + hinge + roll, -88 + handoff.hand, drop),
      mix(1, onRight ? 0.59 : 0.88, drop),
      mix(1, onRight ? 0.65 : 0.84, drop)
    );
    palm.place(wrist, handoff.hand, width, 1);
  };
}
