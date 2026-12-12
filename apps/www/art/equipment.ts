import type { Point } from "#www/src/world/geometry";
import {
  laptopDeck,
  macBook,
  display as monitor,
  laptop as notebook,
  project,
  standFoot,
} from "#www/src/world/geometry";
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
  rect,
  repeat,
  star,
} from "./ink.ts";

type Projection = (u: number, v: number) => Point;

function contour(
  place: Projection,
  x = 0,
  y = 0,
  width = 1,
  height = 1,
  radius = 0.025
) {
  const ratio = Math.min(height * 0.49, radius * 1.5);
  const r = Math.min(radius, width * 0.49);
  const point = (u: number, v: number) =>
    place(x + u, y + v)
      .map(n)
      .join(" ");
  return `M${point(r, 0)}L${point(width - r, 0)}Q${point(width, 0)} ${point(width, ratio)}L${point(width, height - ratio)}Q${point(width, height)} ${point(width - r, height)}L${point(r, height)}Q${point(0, height)} ${point(0, height - ratio)}L${point(0, ratio)}Q${point(0, 0)} ${point(r, 0)}Z`;
}

function fanSlots(place: Projection, y: number, count: number, tint: string) {
  return repeat(count, (i) =>
    path(contour(place, 0.07 + i * (0.86 / count), y, 0.009, 0.03, 0.005), tint)
  );
}

// Project the horizontal and vertical tangents at each decal's centre.
// Both axes have the same size in metres, so round stickers become ellipses
// in the same perspective as the case underneath them.
function sticker(panel: typeof monitor, u: number, v: number, print: string) {
  const [x, y] = panel.surface(u, v);
  const [right, down] = panel.surface(u + 0.001 / panel.width, v);
  const [across, bottom] = panel.surface(u, v + 0.001 / panel.height);
  return group(
    `matrix(${right - x} ${down - y} ${across - x} ${bottom - y} ${x} ${y})`,
    print
  );
}

export function display() {
  const face: Projection = (u, v) => monitor.surface(u, v, 0);
  const back = monitor.surface;
  const foot: Projection = (u, v) => project(standFoot(u, v));
  const pad: Projection = (u, v) => project(standFoot(u, v, 0.74));
  return (
    gradient(
      "titanium",
      ["#2e2a41", "#4b465a", "#273144", "#2a2236"],
      0.72,
      0.85
    ) +
    gradient("arm-metal", ["#2e2339", "#6a5a66", "#836665", "#a27666"], 1, 0) +
    fade(0.55, path("M29 753L298 717L401 734L358 759L91 768Z", ink)) +
    path(contour(pad), "#332135", ink, 4) +
    path(contour(foot), paint("arm-metal"), ink, 4) +
    line(
      `M${foot(0.04, 0.02)}L${foot(0.99, 0.02)}L${foot(0.99, 0.9)}M${foot(0.18, 0.36)}L${foot(0.46, 0.36)}`,
      "#f8b065",
      2.5
    ) +
    line("M294 739Q212 731 150 738Q87 736 44 721S-82 723 -102 728", ink, 6) +
    path(contour(face), "#d38c63", ink, 6) +
    line(contour(face, 0.005, 0.009, 0.987, 0.974), "#ffd577", 3.7) +
    path(contour(back), paint("titanium"), ink, 5.7) +
    clip(
      "monitor-rim",
      path(contour(back), ink),
      fade(
        0.12,
        path(
          "M433 373L281 711L484 775L628 378ZM383 371L239 693L251 706L401 365Z",
          "#efa869"
        )
      ) +
        path(
          contour(back, 0.018, 0.018, 0.964, 0.964),
          "none",
          "#8f7676",
          1.9
        ) +
        fanSlots(back, 0.06, 50, "#1b172b") +
        fanSlots(back, 0.9, 50, "#171425") +
        path(contour(back, 0.12, 0.83, 0.25, 0.04), "#151421", ink, 1.6) +
        repeat(3, (i) =>
          path(contour(back, 0.14 + i * 0.08, 0.837, 0.05, 0.022), "#78747d")
        ) +
        repeat(4, (i) =>
          dot(
            ...back(0.09 + (i % 2) * 0.82, 0.13 + Math.floor(i / 2) * 0.72),
            3.6,
            "#554756",
            ink,
            2.2
          )
        )
    ) +
    // The stand and tilt hinge sit on the side of the panel facing the visitor.
    path(contour(back, 0.34, 0.33, 0.32, 0.35, 0.06), "#483d50", ink, 4) +
    oval(337, 532, 32, 45, "#32293c", ink, 4.7) +
    oval(332, 533, 28, 40, "#635762", "#a77d6e", 2.5) +
    path(
      "M304 532Q313 506 357 513L335 731Q305 745 271 732Z",
      paint("arm-metal"),
      ink,
      5.2
    ) +
    path("M357 514L369 530L347 721L335 732Z", "#352c3f", ink, 4.2) +
    line("M351 525L330 724", "#c09579", 3.3) +
    oval(314, 657, 14, 24, "#242234", "#99888a", 2.2) +
    line("M318 650Q290 719 197 708T80 680", ink, 5.5) +
    move(326, 570, star(0, 0, 18, "#ffcc7b") + star(12, -13, 7, "#ffedc5"), 7) +
    sticker(
      monitor,
      0.826,
      0.61,
      dot(0, 0, 46, "#ffe5ae", "#141324", 3.6) +
        dot(0, 0, 40, "#23434d") +
        repeat(3, (i) =>
          move(0, 0, oval(0, 0, 32, 12, "none", "#95dbc1", 2.4), i * 60)
        ) +
        dot(0, 0, 7, "#fd9d4c") +
        star(26, -23, 10, "#fff4bf")
    ) +
    sticker(
      monitor,
      0.81,
      0.192,
      move(
        0,
        0,
        path("M-18 -6L-1 -24L18 -13L24 25L-19 18Z", "#fbdd95", ink, 3.8) +
          path("M-12 11V-10H-3L11 7V-11H17V16H8L-5 0V13Z", "#bf5034"),
        12,
        1.08
      )
    )
  );
}

// Millimetres on the centre of the lid. The glossy inlay reflects the
// window differently from the anodised aluminium around it.
function appleMark() {
  const apple =
    "M0 -13C-6 -13 -10 -19 -18 -14C-29 -7 -23 13 -15 23C-9 31 -6 25 0 25C7 25 11 31 16 24Q22 18 24 11C13 6 13 -5 22 -11Q16 -18 8 -16C4 -15 2 -13 0 -13ZM-1 -16C-2 -23 5 -29 12 -30C12 -23 6 -16 -1 -16Z";
  return (
    gradient("polish", ["#191320", "#332939", "#12101b", "#251a26"], 0.3, 1) +
    path(apple, paint("polish"), "#927f79", 0.65) +
    line("M-21 -10Q-16 -18 -8 -15M3 -18Q9 -21 10 -26", "#66545a", 0.95)
  );
}

function keycaps(top: Projection) {
  // Read each row from the seat, looking back towards the visitor.
  const units = (count: number) => Array.from({ length: count }, () => 1);
  const rows = [
    [1.5, ...units(12), 1.5],
    [...units(13), 2],
    [1.5, ...units(12), 1.5],
    [1.75, ...units(11), 2.25],
    [2.25, ...units(10), 2.75],
    [1, 1, 1, 1.25, 6.5, 1.25, 1, 1, 1],
  ];
  const pitch = 0.88 / 15;
  return (
    path(contour(top, 0.053, 0.088, 0.894, 0.534), "#171421", ink, 2.1) +
    rows
      .map((row, j) => {
        let u = 0.94;
        const v = 0.102 + j * 0.086;
        return row
          .map((span, i) => {
            u -= span * pitch;
            const key = contour(
              top,
              u + 0.003,
              v,
              pitch * span - 0.006,
              0.075,
              0.008
            );
            const touch = j === 0 && i === row.length - 1;
            const arrows = j === 5 && i >= row.length - 3;
            return (
              path(key, "#393343", "#14111b", 1.3) +
              line(
                `M${top(u + 0.011, v + 0.005)}L${top(u + span * pitch - 0.011, v + 0.005)}`,
                "#8f776f",
                0.9
              ) +
              (touch
                ? path(
                    contour(top, u + 0.022, v + 0.008, 0.043, 0.06, 0.022),
                    "#191621"
                  )
                : "") +
              (arrows
                ? line(
                    `M${top(u + 0.003, v + 0.037)}L${top(u + pitch - 0.003, v + 0.037)}`,
                    ink,
                    1.4
                  )
                : "")
            );
          })
          .join("");
      })
      .join("")
  );
}

export function laptop() {
  const face: Projection = (u, v) => notebook.surface(u, v, 0);
  const top: Projection = (u, v) => project(laptopDeck(u, v));
  const base: Projection = (u, v) =>
    project(laptopDeck(u, v, -macBook.chassis));
  const side: Projection = (u, v) =>
    project(laptopDeck(1, u, -v * macBook.chassis));
  const back = notebook.surface;
  return (
    gradient(
      "lid",
      ["#433849", "#595461", "#80706b", "#494554", "#322d3b"],
      0.94,
      0.56
    ) +
    gradient("aluminium", ["#373044", "#736371", "#968074"], 1, 0.22) +
    fade(
      0.52,
      group("translate(-35 11)", path(contour(base), "#221326", "#221326", 11))
    ) +
    path(contour(base), "#3c3444", ink, 4.2) +
    path(
      `M${top(0, 0)}L${top(1, 0)}L${top(1, 0.965)}Q${base(1, 1)} ${base(1, 0.96)}L${base(1, 0.03)}L${base(0, 0.03)}Z`,
      "#675867",
      ink,
      3
    ) +
    path(contour(top, 0, 0, 1, 1, 0.042), paint("aluminium"), ink, 3) +
    // The power connector, two USB-C ports and audio jack on the left edge.
    path(
      contour(side, 0.077, 0.25, 0.072, 0.45, 0.019),
      "#2c2134",
      "#cca485",
      1.3
    ) +
    path(contour(side, 0.19, 0.28, 0.044, 0.42, 0.021), ink) +
    path(contour(side, 0.26, 0.28, 0.044, 0.42, 0.021), ink) +
    path(contour(side, 0.365, 0.28, 0.021, 0.43, 0.01), "#171421") +
    keycaps(top) +
    repeat(4, (i) =>
      line(
        `M${top(0.955 + i * 0.008, 0.106)}L${top(0.955 + i * 0.008, 0.59)}`,
        "#393042",
        1.2
      )
    ) +
    path(
      contour(top, 0.295, 0.646, 0.41, 0.321, 0.024),
      "#766777",
      "#3b2e3b",
      2
    ) +
    path(contour(top, 0.064, 0.012, 0.872, 0.047), "#211d29", ink, 2) +
    path(contour(face, 0, 0, 1, 1, 0.045), "#907871", ink, 4) +
    path(contour(back, 0, 0, 1, 1, 0.045), paint("lid"), ink, 4.6) +
    clip(
      "brushed",
      path(contour(back, 0, 0, 1, 1, 0.045), ink),
      fade(
        0.065,
        path(
          `M${back(0.22, 0)}L${back(0.62, 0)}L${back(1, 0.84)}L${back(1, 1)}L${back(0.7, 1)}Z`,
          "#ffe2bb"
        )
      ) +
        line(contour(back, 0.009, 0.009, 0.982, 0.982, 0.037), "#9d8a85", 1.9) +
        line(
          `M${back(0.55, 0.009)}L${back(0.95, 0.009)}Q${back(0.991, 0.009)} ${back(0.991, 0.075)}L${back(0.991, 0.4)}`,
          "#f6cd8f",
          2.5
        )
    ) +
    sticker(notebook, 0.5, 0.5, appleMark())
  );
}

function hinge(x: number, y: number) {
  return move(
    x,
    y,
    dot(0, 0, 17, "#443543", ink, 4.3) +
      dot(2, -1, 10, "#6b4d50", ink, 3) +
      dot(4, -3, 4, "#e8c186") +
      line("M2 -4L6 -6", ink, 1.5)
  );
}

export function boom() {
  return (
    oval(597, 679, 27, 6, "#3d1d24") +
    path("M578 659L609 660L613 680L576 678Z", "#3f3040", ink, 3.8) +
    line("M595 659L630 471L692 530", ink, 17) +
    line("M595 659L630 471L692 530", "#4b3b4e", 9) +
    line("M606 660L637 492L675 535", ink, 5.6) +
    line("M598 646L634 480M640 475L692 521", "#e19454", 2.6) +
    line("M580 668Q581 554 616 480Q634 451 695 520L711 511", "#241a28", 4.3) +
    line("M618 528L607 582M604 598L601 612", "#80707a", 4) +
    hinge(595, 659) +
    hinge(630, 471) +
    hinge(680, 527)
  );
}

export function microphone() {
  return move(
    684,
    528,
    gradient(
      "mic",
      ["#1b1825", "#413446", "#58435a", "#2c263a", "#a36b53"],
      1,
      0
    ) +
      rect(-47, -14, 103, 50, "#433546", 17, ink, 3) +
      path("M-35 -19H44V47Q37 64 6 62Q-28 63 -35 51Z", paint("mic"), ink, 4.2) +
      line("M-30 47Q-2 57 39 44M-34 19Q1 28 44 17", ink, 3) +
      line("M39 17V42M44 11V19", "#f7ad5e", 3.7) +
      path(
        "M-39 5V-24Q-39 -61 5 -61Q47 -61 47 -26V6Q12 23 -39 5Z",
        "#241e2e",
        ink,
        4.8
      ) +
      clip(
        "mesh",
        path("M-35 2V-24Q-35 -58 5 -58Q43 -58 43 -26V4Q12 17 -35 2Z", ink),
        rect(-41, -67, 96, 81, paint("mic")) +
          repeat(16, (i) =>
            line(`M-39 ${i * 5 - 69}q39 16 84 1`, "#181826", 2.2)
          ) +
          repeat(20, (i) => line(`M${i * 4 - 41} -70v87`, "#221c2e", 1.8))
      ) +
      line("M14 -60Q45 -58 46 -30V0", "#ffbe6e", 4.1) +
      line("M-47 -11L-44 27Q-36 45 32 39Q54 37 53 -11", ink, 5) +
      dot(-38, 24, 7, "#674956", ink, 3.5) +
      dot(25, 27, 3, "#98e6bb") +
      rect(-22, 65, 56, 8, ink, 3),
    68,
    0.68
  );
}
