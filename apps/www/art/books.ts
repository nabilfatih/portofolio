import { books } from "#www/src/content/books";
import { shelf } from "#www/src/world/objects";
import { pot, vine } from "./garden.ts";
import {
  clip,
  dot,
  fade,
  gradient,
  group,
  ink,
  line,
  move,
  n,
  oval,
  paint,
  path,
  random,
  rect,
  repeat,
  star,
} from "./ink.ts";
import { title } from "./lettering.ts";
import { plank, timber } from "./material.ts";

const palette = [
  "#964033",
  "#ca5d32",
  "#e6ab55",
  "#dbbb7c",
  "#355853",
  "#2c706f",
  "#283b50",
  "#593447",
  "#6a5856",
  "#72816c",
  "#ad7249",
] as const;

function spine(w: number, h: number, color: string, kind: number) {
  const box = rect(0, -h, w, h, color, 3, ink, 2.4);
  const mid = w / 2;
  const label = kind % 4 === 0 ? "#47212a" : "#f1cb85";
  return (
    box +
    move(
      0,
      -h,
      fade(0.33, rect(1, 2, w * 0.25, h - 3, "#2b1d30", 2)) +
        fade(0.37, rect(w - 5, 0, 3.8, h - 1, "#ffcf79", 1)) +
        line(`M3 9H${w - 3}M3 ${h - 12}H${w - 3}`, label, 1.9) +
        (kind % 3 === 0
          ? line(`M3 14H${w - 3}M3 ${h - 17}H${w - 3}`, label, 1.2)
          : "") +
        (kind % 2
          ? rect(3, 14, w - 6, 13, label, 0, ink, 1.2)
          : star(mid, 26, 6, label)) +
        move(mid, h / 2, path("M0 -12L5 0L0 12L-5 0Z", "none", label, 1.5)) +
        dot(mid, h - 24, 2.3, label)
    )
  );
}

function cluster(
  id: number,
  start: number,
  stop: number,
  y: number,
  maxHeight = 139
) {
  const pick = random(928 + id * 497);
  let x = start;
  return repeat(27, (i) => {
    if (x > stop - 14) {
      return "";
    }
    const w = Math.min(n(pick(17, 36)), stop - x);
    const h = n(pick(maxHeight * 0.7, maxHeight));
    const turn = (i + id) % 7 === 0 ? n(pick(-14, -7)) : 0;
    const c = palette[Math.floor(pick(0, palette.length))] ?? "#4d3731";
    if (turn) {
      x += Math.abs(Math.sin(turn / 57.3)) * h;
    }
    const book = move(x, y, spine(w, h, c, id + i), turn);
    x += w + 1;
    return book;
  });
}

function stack(seed: number, width: number) {
  const pick = random(seed);
  return repeat(4, (i) => {
    const tint = palette[(seed + i * 3) % palette.length] ?? "#784456";
    return move(
      pick(-9, 9),
      -i * 26,
      rect(0, -25, width, 25, tint, 3, ink, 2.4) +
        rect(6, -21, width - 9, 16, "#edbe7b", 1, ink, 1.5) +
        repeat(3, (j) =>
          line(`M14 ${-17 + j * 4}h${width - pick(24, 40)}`, "#b47f58", 1)
        ) +
        rect(0, -24, 8, 22, tint, 3)
    );
  });
}

function camera() {
  return (
    rect(-7, -64, 118, 64, "#9f7870", 8, ink, 4) +
    rect(17, -76, 47, 19, "#bc8f64", 2, ink, 3.7) +
    rect(73, -71, 24, 17, "#322638", 5, ink, 3.3) +
    rect(-7, -45, 118, 43, "#362333", 6, ink, 3) +
    rect(2, -60, 13, 9, "#f7b976", 1) +
    dot(44, -29, 36, "#bd8556", ink, 3.4) +
    dot(44, -29, 31, "#462e40", ink, 3) +
    dot(44, -29, 24, "#242033", "#6d5264", 3) +
    dot(44, -29, 14, "#192039", "#805e72", 2) +
    dot(50, -34, 6, "#7ab1b0") +
    line("M25 -18Q29 -10 42 -8", "#ff9f4f", 2.5)
  );
}

export function favourites() {
  const heights = [119, 116, 122, 120, 114, 117, 122] as const;
  return books
    .map((book, i) => {
      const label = book.title;
      const h = heights[i] ?? 113;
      const width = Math.min(h - 18, label.length * 12.5);
      const color = "#fff4be";
      // Fit the unbroken title along the spine. A small emblem fills the
      // lower panel only when there is enough room below the lettering.
      const size = Math.min(15, (width * 2.26) / label.length);
      const mark = h - width >= 45;
      return move(
        shelf.left + i * shelf.spacing,
        shelf.base - h,
        rect(0, 0, 36, h, book.color, 3, ink, 2.4) +
          fade(0.5, rect(1, 2, 4, h - 4, ink, 1.4)) +
          fade(0.36, rect(32, 2, 2, h - 4, color, 1)) +
          line(`M5 6H31M5 ${h - 6}H31`, "#edac61", 1.9) +
          move(
            18 + size / 2,
            (h - width - (mark ? 17 : 0)) / 2,
            title(label, color, width, size),
            90
          ) +
          (mark ? move(18, h - 20, diagram(book.cover), 0, 0.125) : "")
      );
    })
    .join("");
}

export function bookcase() {
  const depth = repeat(5, (i) =>
    move(
      0,
      95 + i * 148,
      rect(-230, 0, 519, 144, "#251b2b") +
        rect(-230, 0, 520, 141, paint("darkwood"), 2, ink, 3) +
        path(
          "M-238 0H292L272 20L-213 33L-193 115H250L289 140H-238Z",
          "#281828"
        ) +
        fade(0.76, rect(-225, 0, 514, 142, paint("book-shade")))
    )
  );
  const shelves = repeat(6, (i) =>
    move(
      0,
      94 + i * 148,
      path("M-231 -8H280L303 6L-231 9Z", paint("oak"), ink, 3.8) +
        plank(-231, 1, 548, 16, "walnut") +
        line("M218 2H313", "#f49b5b", 2.6)
    )
  );
  return (
    timber() +
    gradient("book-shade", ["#130d1d", "#2c1923", "#59352c"]) +
    gradient(
      "strip",
      [
        [0, "#241426", 0.68],
        [0.84, "#39203a", 0.03],
        [1, "#ff9933", 0.22],
      ],
      1,
      0
    ) +
    fade(0.63, rect(-230, 63, 562, 806, ink, 4)) +
    rect(-238, 46, 544, 828, paint("upright"), 3, ink, 6) +
    depth +
    clip(
      "shelves",
      rect(-220, 75, 509, 799, ink),
      cluster(21, -208, 263, 242, 121) +
        cluster(72, -211, 17, 389, 126) +
        cluster(313, -211, -102, 537, 127) +
        move(-93, 535, stack(82, 119)) +
        move(63, 533, camera()) +
        cluster(417, 252, 304, 538, 117) +
        cluster(124, -219, 283, 683, 122) +
        cluster(832, -200, 255, 826, 122) +
        rect(-219, 80, 540, 799, paint("strip")) +
        repeat(5, (i) =>
          fade(
            0.23,
            path(`M-214 ${101 + i * 148}h509l-36 37l-473 34Z`, "#28112a")
          )
        )
    ) +
    rect(286, 62, 27, 804, paint("upright"), 2, ink, 4) +
    line("M310 97V834", "#f7ab56", 3) +
    shelves +
    plank(-238, 72, 563, 32, "oak") +
    plank(-240, 44, 571, 33, "darkwood") +
    move(133, 247, pot(741, true), 0, 0.54) +
    move(238, 49, pot(281, false), 0, 0.9) +
    fade(0.29, rect(-219, 84, 493, 576, "#211733"))
  );
}

export function greenery() {
  return (
    move(204, -23, vine(704, 192, 0.63), 9) +
    move(313, -22, vine(582, 123, 0.59)) +
    move(22, 76, vine(781, 139, 0.55))
  );
}

export const trail = () => move(246, 12, vine(914, 259, 0.51, true), -6);
export const tendrils = () =>
  move(750, -23, vine(829, 98, 0.51, true)) +
  move(801, -61, vine(94, 147, 0.63, true));

type Cover = (typeof books)[number]["cover"];

function diagram(kind: Cover) {
  switch (kind) {
    case "earth":
      return (
        dot(0, 0, 59, "#82bfa0", ink, 4) +
        clip(
          "eco",
          dot(0, 0, 58, ink),
          path(
            "M-65 -40L-12 -59L-6 -38L-33 -23L-41 -8L-26 -1L-14 -7L2 10L-5 25L-25 16L-15 47L-27 53L-50 24ZM25 -47L54 -55L41 -21L55 -18L50 -5L26 5L39 35L19 49L9 18L4 -1L18 -16Z",
            "#336c5d"
          )
        ) +
        line("M-54 9Q-41 37 2 49", "#d8da8e", 4)
      );
    case "sun":
      return (
        repeat(22, (i) =>
          move(0, 0, path("M-4 -46L0 -66L4 -46Z", "#fbb251"), (i * 360) / 22)
        ) + dot(0, 0, 41, "#ffe7a0")
      );
    case "moon":
      return path(
        "M22 -61C-32 -19 6 39 61 19Q28 79 -30 51Q-94 15 -52 -38Q-23 -70 22 -61Z",
        "#ffda8b"
      );
    case "atom":
      return (
        repeat(3, (i) =>
          move(
            0,
            0,
            oval(0, 0, 65, 21, "none", "#fff3b9", 3) +
              dot(49, -14, 6, "#f99e41"),
            i * 60
          )
        ) + dot(0, 0, 12, "#f49235")
      );
    case "spiral":
      return repeat(65, (i) =>
        move(
          0,
          0,
          rect(i * 0.29, i * 0.56, i * 0.5, i * 0.5, "none", 0, "#ffdf92", 1.5),
          i * 10
        )
      );
    case "cosmos":
      return group(
        "rotate(-24)",
        dot(0, 0, 42, "#e8795a") +
          line(
            "M-41 -14C-102 -8 -63 6 0 6S105 -7 41 -14M-36 2Q-8 -3 32 -1",
            "#ffdb83",
            5.5
          )
      );
    case "comic":
      return (
        path(
          "M-47 -50L-15 -39L3 -68L18 -33L57 -46L41 -11L77 2L41 14L49 54L14 38L-6 69L-21 38L-58 52L-44 17L-76 -1L-43 -17Z",
          "#ffcb50",
          ink,
          4
        ) + path("M4 -44L-21 6H-3L-9 42L24 -8H4L18 -44Z", "#d54e33", ink, 3)
      );
    default:
      return "";
  }
}

export function cover(kind: Cover) {
  return move(
    100,
    77,
    diagram(kind) +
      repeat(11, (i) =>
        star(
          Math.cos(i * 1.72) * 85,
          Math.sin(i * 1.72) * 65,
          (i % 3) + 3,
          "#ffe5a0"
        )
      )
  );
}
