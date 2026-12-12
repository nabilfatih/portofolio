import { books } from "#www/src/content/books";
import type { Bounds } from "./layout.ts";

// These are local coordinates on the pinboard. The artwork and picking
// use the same transform, even when the camera is zoomed or panned.
export const pinboard = { x: 33, y: -15, scale: 0.89 };
export const prints = [
  [433, 183, -9, 0],
  [583, 161, 6, 1],
  [740, 187, -6, 2],
  [696, 316, 10, 3],
  [538, 298, -8, 7],
  [406, 322, 4, 8],
] as const;
export const boardBox: Bounds = [337, 90, 456, 293];
export const shelfBox: Bounds = [4, 250, 283, 147];
export const shelf = { left: 20, spacing: 37, base: 389 };

export function bookAt(x: number, y: number) {
  const local = shelfBox[0] + x * shelfBox[2] - shelf.left;
  const height = shelf.base - (shelfBox[1] + y * shelfBox[3]);
  const index = Math.floor(local / shelf.spacing);
  if (index < 0 || index >= books.length || height < 0 || height > 123) {
    return;
  }
  return index;
}

export function printAt(x: number, y: number) {
  const localX = (boardBox[0] + x * boardBox[2] - pinboard.x) / pinboard.scale;
  const localY = (boardBox[1] + y * boardBox[3] - pinboard.y) / pinboard.scale;
  for (const [px, py, angle, index] of prints) {
    const theta = (angle * Math.PI) / 180;
    const dx = localX - px;
    const dy = localY - py;
    const u = dx * Math.cos(theta) + dy * Math.sin(theta);
    const v = -dx * Math.sin(theta) + dy * Math.cos(theta);
    const scale = printScale(index);
    if (Math.abs(u) <= 61 * scale && v >= -6 * scale && v <= 108 * scale) {
      return index;
    }
  }
}

export const printScale = (index: number) => (index === 8 ? 0.84 : 0.98);
