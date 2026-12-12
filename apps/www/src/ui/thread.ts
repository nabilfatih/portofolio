import { Effect } from "effect";
import { Mount } from "effect/ui";

interface Pin {
  readonly x: number;
  readonly y: number;
}

/** End each segment beneath the head of the pin. The turns go around the
 * outside of the prints, clear of their date labels and of the wood frame. */
function cord(pins: Pin[]) {
  const segments: string[] = [];
  const radius = 3.9;
  for (const [index, pin] of pins.entries()) {
    const next = pins[index + 1];
    if (!next) {
      break;
    }
    const turn = (index + 1) % 3 === 0;
    const direction = Math.floor(index / 3) % 2 === 0 ? 1 : -1;
    const from = pin.x + radius * direction;
    const to = next.x + radius * direction * (turn ? 1 : -1);
    const midpoint = (from + to) / 2;
    const sag = (pin.y + next.y) / 2 + 4;
    if (turn) {
      const edge = direction > 0 ? 287 : 13;
      const before = edge - direction * 5;
      segments.push(
        `M${from} ${pin.y} L${before} ${pin.y + 1} Q${edge} ${pin.y + 1} ${edge} ${pin.y + 7} V${next.y - 6} Q${edge} ${next.y - 1} ${before} ${next.y - 1} L${to} ${next.y}`
      );
    } else {
      segments.push(`M${from} ${pin.y} Q${midpoint} ${sag} ${to} ${next.y}`);
    }
  }
  return segments.join(" ");
}

export const BoardThread = Mount.make("BoardThread", {}, (board: HTMLElement) =>
  Effect.callback<never>(() => {
    const svg = board.querySelector("svg.string");
    if (!svg) {
      return;
    }
    const pins = [...board.querySelectorAll(".pin")];
    const strings = svg.querySelectorAll("path");
    const resize = () => {
      const frame = svg.getBoundingClientRect();
      if (!(frame.width && frame.height)) {
        return;
      }
      const coordinates = pins.map((node) => {
        const dot = node.getBoundingClientRect();
        return {
          x: Math.round(
            ((dot.left - frame.left + dot.width / 2) * 300) / frame.width
          ),
          y: Math.round(
            ((dot.top - frame.top + dot.height / 2) * 300) / frame.height
          ),
        };
      });
      const path = cord(coordinates);
      for (const thread of strings) {
        thread.setAttribute("d", path);
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(board);
    for (const node of board.querySelectorAll(".photo")) {
      observer.observe(node);
    }
    return Effect.sync(() => observer.disconnect());
  })
);
