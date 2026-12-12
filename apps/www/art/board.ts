import { milestones } from "#www/src/content/story";
import { wallClock } from "#www/src/world/geometry";
import {
  dot,
  fade,
  gradient,
  ink,
  line,
  move,
  oval,
  paint,
  path,
  rect,
  repeat,
} from "./ink.ts";
import { title } from "./lettering.ts";
import { flecks, metalPin, plank, timber } from "./material.ts";
import type { Memory } from "./postcards.ts";
import { postcard } from "./postcards.ts";

function print(key: Memory, date: string) {
  return (
    fade(0.6, path("M-9 12L125 8L128 123L-11 125Z", "#5a3029")) +
    rect(0, 0, 122, 114, "#fff0c8", 2, ink, 2.2) +
    move(7, 8, postcard(key), 0, 0.54) +
    rect(7, 8, 108, 74, "none", 0, "#875340", 1.3) +
    move(35, 90, title(date, "#432838", 52, 16))
  );
}

const positions = [
  [433, 183, -9],
  [583, 161, 6],
  [740, 187, -6],
  [696, 316, 10],
  [538, 298, -8],
  [406, 322, 4],
] as const;
const order = [0, 1, 2, 3, 7, 8] as const;

function pinboard() {
  const thread =
    "M434 184Q500 196 583 164Q666 182 741 192L696 319Q608 327 538 302L406 326M583 164Q601 244 696 319M433 183L516 302";
  return (
    timber() +
    flecks("cork", 673, "#543228", "#fdda8f", 1750) +
    gradient(
      "board-shadow",
      [
        [0, "#2b1933", 0.48],
        [0.68, "#371023", 0.06],
        [1, "#ffba61", 0.14],
      ],
      1,
      0
    ) +
    fade(0.48, rect(327, 132, 534, 362, ink, 7)) +
    rect(342, 112, 520, 364, paint("oak"), 7, ink, 6) +
    rect(358, 131, 488, 326, "#b96b3d", 4, ink, 4) +
    rect(358, 131, 488, 326, paint("cork"), 4) +
    line("M359 452V134H844", "#633528", 7) +
    line("M349 118H855V469", "#ffc268", 3.6) +
    line(
      "M344 114L363 132M862 114L844 132M344 475L360 456M844 456L861 474",
      ink,
      2
    ) +
    move(
      619,
      253,
      rect(0, 0, 63, 59, "#f5bd51", 1, ink, 1.8) +
        path("M32 47C-6 28 20 9 32 25C47 9 68 29 32 47Z", "#b44134") +
        metalPin(33, 6, 5),
      -11
    ) +
    move(
      505,
      236,
      rect(0, 0, 41, 98, "#eab174", 1, ink, 1.5) +
        repeat(4, (i) => dot(20, 17 + i * 20, 5, "#f8cb7c", "#884632", 1.7)),
      7
    ) +
    positions
      .map(([x, y, angle], i) => {
        const m = milestones[order[i] ?? 0];
        return move(
          x,
          y,
          move(-61, -6, print(m.key, m.year.slice(0, 4))),
          angle,
          i === 5 ? 0.84 : 0.98
        );
      })
      .join("") +
    line(thread, "#5a2c31", 5.5) +
    line(thread, "#db3826", 3.8) +
    positions
      .map(([x, y], i) => metalPin(x, y, 8.2, i % 3 ? "#d8392e" : "#d04a22"))
      .join("") +
    fade(0.7, rect(343, 113, 519, 362, paint("board-shadow"), 5)) +
    move(
      756,
      442,
      path(
        "M0 0L6 2L9 -1L69 -2L66 2L71 6L68 16L4 19L6 16L0 15Z",
        "#e8bb7e",
        sepiaColor,
        1.4
      ),
      -6
    ) +
    plank(352, 470, 510, 8, "walnut")
  );
}

export const board = () => move(33, -15, pinboard(), 0, 0.89);

const sepiaColor = "#864334";

export function clockBase() {
  return move(
    wallClock.x,
    wallClock.y,
    oval(-9, 9, 61, 61, "#612f30") +
      dot(0, 0, 62, "#422435", ink, 4.6) +
      dot(0, 0, 57, "#e9a155", "#763932", 3.4) +
      dot(0, 0, 50, "#ffe6ad", ink, 3.6) +
      line("M-28 -35Q7 -58 38 -21", "#fcbe76", 4) +
      repeat(60, (i) =>
        move(
          0,
          0,
          line(
            `M0 -46V-${i % 5 === 0 ? 36 : 43}`,
            ink,
            i % 5 === 0 ? 3.5 : 1.55
          ),
          i * 6
        )
      ) +
      fade(
        0.44,
        path("M-37 -29Q-17 -57 16 -45L-34 34Q-42 28 -46 15Z", "#fff1be")
      ) +
      line("M0 -46V-36M-46 0H-36M46 0H36M0 46V36", ink, 3.8) +
      line("M43 -41Q65 -19 58 11", "#ffcd76", 3.5)
  );
}

export function handsAt(minute: number) {
  return move(
    wallClock.x,
    wallClock.y,
    move(0, 0, line("M0 6V-27", ink, 5.4), minute / 2) +
      move(0, 0, line("M0 8V-38", "#932e27", 3.8), minute * 6) +
      dot(0, 0, 4, "#ffe4ab", ink, 2.8)
  );
}
