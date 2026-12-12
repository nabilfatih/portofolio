export interface Joint {
  readonly x: number;
  readonly y: number;
}

export const near = {
  shoulder: { x: 1073, y: 567 },
  elbow: { x: 1094, y: 768 },
  wrist: { x: 922, y: 790 },
};
export const far = {
  shoulder: { x: 816, y: 568 },
  elbow: { x: 742, y: 646 },
  wrist: { x: 694, y: 741 },
};

export const rad = Math.PI / 180;

export function segment(start: Joint, end: Joint) {
  const x = end.x - start.x;
  const y = end.y - start.y;
  return { length: Math.hypot(x, y), angle: Math.atan2(-x, y) / rad };
}
