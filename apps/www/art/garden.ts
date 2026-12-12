import {
  clip,
  dot,
  fade,
  glow,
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
} from "./ink.ts";

type Greens = readonly [
  shadow: string,
  mid: string,
  light: string,
  vein: string,
];

const moss: Greens = ["#193439", "#2a5650", "#619462", "#a3ba58"];
const lime: Greens = ["#314034", "#537439", "#91a640", "#ffcc58"];
const shade: Greens = ["#141c2b", "#1d3139", "#27514a", "#477050"];

function leaf(palette: Greens, slits: boolean) {
  const [shadow, mid, light, vein] = palette;
  return (
    path(
      "M0 5C-29 -14 -66 30 -44 71C-23 111 -11 103 2 134C18 109 57 87 57 47C56 24 33 -21 0 5Z",
      mid,
      ink,
      3.8
    ) +
    path(
      "M0 5Q-4 49 2 134C-11 103 -23 111 -44 71C-60 33 -35 -10 0 5Z",
      shadow
    ) +
    path("M0 5Q40 -20 55 42Q37 17 10 29L32 10L0 15Z", light) +
    path("M3 130Q39 87 56 53Q49 86 13 119Z", light) +
    line(
      "M0 5Q10 51 2 126M4 35Q16 22 33 23M6 57Q31 39 48 43M6 85Q25 72 43 70",
      vein,
      1.9
    ) +
    line("M3 38Q-4 21 -20 21M5 64Q-27 37 -41 40M4 88Q-9 68 -35 67", mid, 2.1) +
    (slits
      ? path(
          "M57 55Q33 49 17 65Q49 55 56 63M49 81Q24 82 20 95Q37 87 45 89M-48 53Q-24 47 -10 66Q-33 53 -46 59M-32 89Q-22 87 -6 99L-24 96Z",
          shadow
        )
      : "") +
    line("M4 5Q31 -13 50 24", vein, 3.1) +
    fade(
      0.74,
      line("M35 10L42 18M46 24L48 30M44 50L49 48M17 105L22 99", light, 3)
    )
  );
}

export function vine(
  seed: number,
  length: number,
  size: number,
  sunny = false
) {
  const pick = random(seed);
  const x = (t: number) => n(18 * Math.sin(t * 0.022 + seed) + t * 0.08);
  const greens = sunny ? lime : moss;
  const count = Math.floor(length / 24);
  return (
    line(
      `M0 -50${repeat(count + 1, (i) => `L${x(i * 24)} ${i * 24}`)}`,
      "#211e27",
      4
    ) +
    repeat(count, (i) => {
      const y = (count - i) * 24;
      const sign = i % 2 ? 1 : -1;
      const theta = sign * pick(22, 66);
      const offset = pick(6, 23);
      return (
        line(`M${x(y)} ${y - 3}l${-sign * offset} 6`, greens[0], 3.7) +
        move(
          x(y) - sign * offset,
          y + 2,
          leaf(i % 4 === 0 ? moss : greens, false),
          theta,
          size * pick(0.56, 1.03) * (0.55 + (i * 0.55) / count)
        )
      );
    })
  );
}

function sprig(palette: Greens) {
  return (
    path(
      "M0 0C48 -58 101 -62 137 -14Q101 -3 73 -1C33 10 24 -4 0 0",
      palette[1],
      ink,
      3
    ) +
    path("M0 0Q70 -30 137 -14Q66 9 0 0", palette[0]) +
    line("M-12 5Q72 -34 132 -15", palette[3], 2) +
    line("M70 -39Q99 -49 132 -16M94 -35L106 -31", palette[2], 4)
  );
}

export function pot(seed: number, blues = false) {
  const pick = random(seed);
  return (
    oval(0, 0, 66, 8, "#3b2128") +
    path(
      "M-47 -78H47L34 -7Q29 5 -34 -7Z",
      blues ? "#468283" : "#c15a32",
      ink,
      4
    ) +
    path("M-46 -64L-18 -62L-13 -6L-34 -8Z", blues ? "#2c495b" : "#883335") +
    path("M22 -69L40 -70L30 -13L26 -8L13 -12Z", blues ? "#6faca2" : "#fe9853") +
    repeat(8, (i) =>
      move(-35 + i * 10, -39, path("M0 0L4 -9L8 0L4 10Z", "#ffdda1"))
    ) +
    line("M-39 -53Q-2 -46 41 -53M-35 -26Q5 -20 35 -26", "#ffc378", 2.4) +
    rect(-53, -82, 106, 20, blues ? "#74ac9a" : "#e68044", 5, ink, 4) +
    oval(0, -81, 51, 10, "#462834", ink, 3) +
    repeat(20, (i) => {
      const s = i % 2 ? 1 : -1;
      const x = pick(4, 38) * s;
      const y = pick(-171, -99);
      return (
        line(`M${x / 2} -79Q${x / 2} -106 ${x} ${y}`, moss[0], 3.5) +
        group(
          `translate(${n(x)} ${n(y)}) scale(${s} 1) rotate(${n(pick(-50, 48))}) scale(${n(pick(0.3, 0.81))})`,
          sprig(i % 4 === 1 ? lime : moss)
        )
      );
    }) +
    move(-25, -118, leaf(moss, false), 37, 0.66) +
    move(20, -128, leaf(moss, false), -33, 0.48)
  );
}

// Stems meet below the camera. Leave a strip of floor between the leaves,
// the bed frame and the table leg so their distances can be read in motion.
export function foreground() {
  const stems = [
    [2050, 1017, 206, 1.66, moss],
    [1927, 979, 158, 1.39, moss],
    [2117, 1057, 222, 1.52, shade],
    [1982, 1035, 187, 1.99, shade],
    [1892, 1030, 133, 1.51, shade],
    [1864, 1127, 141, 1.35, moss],
    [1980, 1137, 222, 1.63, moss],
    [1964, 1145, 171, 1.62, shade],
    [2067, 1186, 242, 1.87, shade],
    [1871, 1185, 131, 1.85, shade],
    [1929, 1261, 177, 1.6, moss],
  ] as const;
  const right = stems
    .map(
      ([x, y, angle, scale, palette]) =>
        line(`M1991 1266Q1980 1090 ${x} ${y}`, ink, 14) +
        line(`M1991 1266Q1980 1090 ${x} ${y}`, moss[1], 8) +
        move(x, y, leaf(palette, true), angle, scale)
    )
    .join("");
  return right;
}

export function leftLeaves() {
  const pick = random(4128);
  return repeat(8, (i) => {
    const x = pick(-94, 56);
    const y = pick(1092, 1228);
    return move(
      x,
      y,
      leaf(i % 5 === 0 ? moss : shade, true),
      pick(-167, -68),
      pick(1.2, 2.4)
    );
  });
}

export function shadeLamp() {
  const d = "M-31 -84Q-112 -58 -124 23Q-50 67 124 23Q112 -58 32 -84Z";
  return (
    gradient(
      "shade-high",
      ["#392236", "#8e4438", "#ae5131", "#fa8b3e"],
      0.96,
      0.2
    ) +
    gradient("lamp-base", ["#48252d", "#8d5944", "#4b2929"], 1, 0) +
    line("M0 -273V-88", ink, 8) +
    oval(0, -273, 32, 11, paint("lamp-base"), ink, 4) +
    rect(-12, -270, 24, 17, "#764036", 4, ink, 3.5) +
    line("M-6 -266H8", "#c8874e", 2.4) +
    rect(-14, -111, 28, 44, "#ad6140", 6, ink, 4) +
    rect(-30, -92, 60, 32, "#743533", 10, ink, 4.6) +
    path(d, paint("shade-high"), ink, 6) +
    clip(
      "basket",
      path(d, ink),
      repeat(25, (i) =>
        move(
          0,
          -80,
          line(
            `M${i * 2 - 24} -7Q${(i - 12) * 10.4} 31 ${(i - 12) * 11.5} 120`,
            "#3f242a",
            3.3
          )
        )
      ) +
        repeat(15, (i) =>
          line(
            `M-141 ${-85 + i * 8}Q14 ${-104 + i * 8} 141 ${-85 + i * 8}`,
            "#68362a",
            2.1
          )
        ) +
        line("M75 -70Q106 -28 115 18", "#ffcd76", 6)
    ) +
    oval(0, 24, 124, 23, "#834130", ink, 5.6) +
    oval(0, 26, 114, 17, paint("lamp-base"), "#bf7347", 3.4) +
    rect(-19, 12, 38, 33, "#643330", 8, ink, 4) +
    path("M-16 32Q-50 77 0 87Q50 77 16 32Z", "#e6c6a5", "#57343a", 3.8) +
    line("M-9 35L-5 56L0 49L6 56L10 35", "#ae8162", 2.3)
  );
}

export function bulbGlow() {
  return (
    gradient("lamp-lit", ["#fa8232", "#ffc064", "#ff980e"], 1, 0) +
    oval(0, 26, 114, 17, paint("lamp-lit"), "#ffcd72", 3.4) +
    rect(-19, 12, 38, 33, "#643330", 8, ink, 4) +
    glow("photon", "#ffbd22", 0.85) +
    dot(0, 57, 159, paint("photon")) +
    path("M-15 33Q-47 76 0 84Q48 76 15 33Z", "#fffabb", "#ffda61", 2.7) +
    line("M-9 35L-5 56L0 49L6 56L10 35", "#ffad47", 2.3) +
    line("M-20 56Q-22 66 -13 71", "#fff", 4)
  );
}
