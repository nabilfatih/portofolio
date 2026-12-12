import { mix } from "./camera.ts";
import { find, paint } from "./elements.ts";
import { lens } from "./geometry.ts";
import type { Joint } from "./joints.ts";
import { far, near, rad, segment } from "./joints.ts";
import type { Plate } from "./layout.ts";
import { shapes } from "./layout.ts";
import type { Pose } from "./pose.ts";
import { clearDesk } from "./pose.ts";
import { clamp, smooth } from "./weather.ts";

function endPoint(start: Joint, angle: number, length: number) {
  return {
    x: start.x - Math.sin(angle * rad) * length,
    y: start.y + Math.cos(angle * rad) * length,
  };
}

// A percentage translation is relative to each cutout. At phone sizes
// WebKit can round the palm and forearm boxes in opposite directions.
// Measure both from the same world width, including fractional pixels.
const project = (length: number) => `calc(var(--world-unit) * ${length})`;

// A single attachment point in each drawing. The length changes along
// the bone in perspective, leaving the width of the joint independent.
function attach(root: HTMLElement, plate: Plate, pivot: Joint) {
  const node = paint(root, plate);
  const [left, top] = shapes[plate];
  node.style.transformOrigin = `${project(pivot.x - left)} ${project(pivot.y - top)}`;
  return {
    node,
    place(
      at: Joint,
      angle: number,
      breadth: number,
      length: number,
      restAngle = 0
    ) {
      const dx = project(at.x - pivot.x);
      const dy = project(at.y - pivot.y);
      node.style.transform = `translate(${dx},${dy}) rotate(${angle}deg) scale(${breadth},${length}) rotate(${-restAngle}deg)`;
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

function walking(p: Pose, side: number) {
  // A shallow three-quarter turn. Use a single projected clavicle for each
  // shoulder socket. The swinging humerus carries the elbow away from the
  // chest without popping an entire arm behind the shirt at mid-stride.
  const swing = side * p.swing;
  const yaw = (p.facing * 19 - p.swing * 2.6) * rad;
  const span = 135;
  const z = side * span * Math.sin(yaw);
  const projection = lens.focal / (lens.focal + z * p.size);
  const shoulder = {
    x: 946 + side * span * Math.cos(yaw) * projection,
    y: 420 + (148 - swing * 2.4 + side * 3 * p.brace) * projection,
  };
  // The nearer arm crosses in front of the hip. The opposite wrist
  // swings away in depth, travelling less across the picture plane.
  const forward = Math.max(0, -side * p.facing);
  const reach = 0.62 * swing + 0.38 * side * p.step;
  const upper = (192 - 5 * swing * swing) * projection;
  const lower = (166 - 13 * reach * reach - 5 * reach * p.facing) * projection;
  const pendulum = -side * 5.6 + 1.4 * p.facing - (2.6 + 4.7 * forward) * swing;
  const bend = -side * 0.8 - 3 * p.facing - (4 + 8.5 * forward) * reach;
  const weight = side === 1 ? p.brace : p.tuck;
  const contact =
    side === 1
      ? support(p, shoulder, upper, lower)
      : { upper: 4 + 8 * p.sit, lower: -69 - 9 * p.sit };
  const humerus = mix(pendulum, contact.upper, weight);
  const radius = mix(bend, contact.lower, weight);
  return {
    shoulder,
    upper,
    lower,
    humerus,
    radius,
    hand: mix(
      radius * 0.87 + 2 * side * p.step + p.facing,
      side === 1 ? -56 - p.tilt : -61,
      weight
    ),
    breadth: projection,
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
    const handoff = walking(p, onRight ? 1 : -1);
    const lift = (onRight ? -7.5 : -12) * reach;
    const hinge = onRight ? 9 * nod + 17 * reach : -5 * reach;
    const roll = (onRight ? -1.5 : 2) * reach;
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
    layer.style.zIndex = t < clearDesk ? "6" : "2";
    sleeve.place(shoulder, tilt, width, upper / top.length, top.angle);
    skin.place(elbow, bend, width, lower / bottom.length, bottom.angle);
    // Turn the fingers down from the keys. Exchange the two drawings at
    // desk height only after the fingertips pass behind its rear edge.
    const drop = smooth((open - 0.06) / 0.87);
    const relaxed = open >= 0.96;
    fingers.node.style.opacity = relaxed ? "0" : "1";
    palm.node.style.opacity = relaxed ? "1" : "0";
    fingers.place(
      wrist,
      bend + roll * (1 - drop),
      width * (1 - 0.16 * drop),
      mix(1, onRight ? 0.62 : 0.85, drop),
      mix(bottom.angle, onRight ? 86 : 96, drop)
    );
    palm.place(wrist, handoff.hand, width, 1);
  };
}
