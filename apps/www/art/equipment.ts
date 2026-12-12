import type { Point } from "#www/src/world/geometry";
import {
  laptopDeck,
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

function catDecal() {
  return (
    path(
      "M-46 -7L-46 -47L-16 -32Q-4 -37 18 -33L41 -49L46 -12Q63 16 32 37Q-4 60 -38 36Q-59 21 -46 -7Z",
      "#ffedca",
      "#5a302c",
      4.4
    ) +
    path("M-38 -37L-21 -23L-37 -16ZM22 -23L36 -37L39 -16Z", "#e5795a") +
    path(
      "M-24 -25L-14 -12L-9 -19L-2 -8L6 -23L12 -16L18 -27Q-7 -32 -24 -25Z",
      "#d8773c"
    ) +
    oval(-22, 1, 6, 9, ink) +
    oval(19, 1, 6, 9, ink) +
    line("M-12 13Q-5 20 0 11Q9 20 14 12", ink, 3.8) +
    line("M-49 10L-33 12M-49 18L-35 17M36 8L52 7M36 16L53 20", "#653632", 2.4)
  );
}

export function laptop() {
  const face: Projection = (u, v) => notebook.surface(u, v, 0);
  const top: Projection = (u, v) => project(laptopDeck(u, v));
  const base: Projection = (u, v) => project(laptopDeck(u, v, -0.016));
  return (
    gradient("lid", ["#957381", "#c59b85", "#e7bb91", "#b48f84"], 0.9, 0.72) +
    fade(0.6, path("M-184 913L174 790L528 869L170 970L-187 923Z", "#221326")) +
    path(contour(base), "#725563", ink, 5) +
    path(
      `M${top(0, 0)}L${top(1, 0)}L${top(1, 1)}L${base(1, 1)}L${base(1, 0)}L${base(0, 0)}Z`,
      "#9d7165",
      ink,
      4
    ) +
    path(contour(top), paint("lid"), ink, 4.2) +
    repeat(5, (j) =>
      repeat(14, (i) =>
        path(
          contour(
            top,
            0.047 + i * 0.065,
            j * 0.093 + 0.12,
            0.059,
            0.077,
            0.006
          ),
          "#473143",
          ink,
          1.5
        )
      )
    ) +
    path(
      contour(top, 0.31, 0.65, 0.38, 0.29, 0.022),
      "#c6a08b",
      "#73443d",
      2.3
    ) +
    path(contour(face), "#613746", ink, 5.2) +
    path(contour(notebook.surface), paint("lid"), ink, 4.7) +
    clip(
      "brushed",
      path(contour(notebook.surface), ink),
      fade(
        0.18,
        path(
          "M-23 558L213 957L266 973L23 553ZM40 578L269 951H292L53 562Z",
          "#fff8d5"
        )
      ) +
        line(
          contour(notebook.surface, 0.012, 0.011, 0.976, 0.972),
          "#ffe6b7",
          2.7
        )
    ) +
    sticker(notebook, 0.52, 0.52, move(0, 0, catDecal(), -11, 0.82)) +
    sticker(
      notebook,
      0.78,
      0.225,
      dot(0, 0, 22, "#db5336", "#ffecc4", 3) + star(0, 0, 14, "#ffe297")
    ) +
    sticker(
      notebook,
      0.79,
      0.78,
      move(
        0,
        0,
        rect(-35, -29, 70, 53, "#315861", 7, "#fff3cf", 5) +
          line("M-17 -12L-6 0L-17 10M1 12H17", "#ffedbd", 4),
        7,
        0.72
      )
    ) +
    line(
      `M${base(1, 0.08)}L${base(1, 0.19)}M${base(1, 0.25)}L${base(1, 0.35)}`,
      ink,
      4.6
    )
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
