import { mug, project } from "#www/src/world/geometry";
import {
  clip,
  dot,
  fade,
  gradient,
  group,
  ink,
  line,
  move,
  oval,
  paint,
  path,
  rect,
  repeat,
  star,
} from "./ink.ts";
import { title } from "./lettering.ts";

export function coffee() {
  const shape = "M-51 -91Q-51 -40 -37 -11Q-19 6 36 -8Q51 -15 53 -88Z";
  return move(
    ...project(mug.center),
    gradient(
      "enamel",
      ["#642235", "#b1322f", "#d84c2d", "#ff9942", "#ffcd73"],
      1,
      0
    ) +
      fade(0.52, oval(-57, 8, 121, 22, "#401e30")) +
      oval(0, 0, 72, 21, "#743335", ink, 4) +
      oval(0, -6, 72, 22, "#cd793f", ink, 3.8) +
      oval(0, -7, 63, 18, "#643034", "#f4a455", 3.4) +
      path(
        "M-43 -73Q-87 -100 -82 -60Q-79 -37 -39 -27L-37 -45Q-67 -53 -66 -70Q-55 -70 -42 -57Z",
        "#ad342d",
        ink,
        4.6
      ) +
      line("M-78 -67Q-71 -88 -49 -72", "#ee8153", 3.4) +
      path(shape, paint("enamel"), ink, 4.7) +
      clip(
        "mug",
        path(shape, ink),
        fade(
          0.54,
          path("M-59 -95L7 -15L52 -32Q66 -15 31 -2L-42 6Z", "#6a1734")
        ) +
          path("M33 -85L44 -85L40 -49L32 -24L34 -65L30 -68Z", "#ffe2a0") +
          line("M-38 -79L-36 -60M-35 -53L-31 -35", "#e36b48", 2.5) +
          star(-2, -44, 23, "#ffe7b0") +
          star(13, -52, 8, "#fff8c4") +
          dot(-16, -51, 2, "#fff3af")
      ) +
      oval(0, -90, 53, 15, "#ffeecc", ink, 4.7) +
      oval(0, -89, 46, 10, "#6e2929", "#f6b26a", 2.3) +
      oval(3, -87, 40, 7, "#3d1d23") +
      line("M4 -81Q35 -82 40 -89M18 -88H26", "#e99859", 2.2),
    0,
    0.95
  );
}

function pencil() {
  return (
    path("M0 0L17 -6H193Q201 -2 193 7H17Z", "#e8892f", ink, 3.5) +
    path("M0 0L18 -5L22 1L18 6Z", "#ffeab9") +
    path("M-3 0L5 -3L5 3Z", ink) +
    rect(166, -6, 17, 13, "#b56e46", 0, ink, 1.8) +
    rect(184, -6, 12, 13, "#dc6851", 3, ink, 1.4) +
    line("M22 4H164", "#9d3e2d", 4) +
    line("M21 -4H161", "#ffcd76", 2.6)
  );
}

function spiral() {
  return (
    path(
      "M0 0H120V75H0ZM75 0V75M75 45H120M92 45V75M75 57H92M84 45V57M84 51H92",
      "none",
      "#bd895f",
      1.3
    ) +
    line(
      "M0 75A75 75 0 0 1 75 0A45 45 0 0 1 120 45A28 28 0 0 1 92 73A17 17 0 0 1 75 56A9 9 0 0 1 84 47A6 6 0 0 1 90 53A3 3 0 0 1 87 56",
      "#65424a",
      2.7
    )
  );
}

function goldenRatio() {
  const pen = "#553044";
  // Allo has no phi or radical, so the two mathematical symbols are
  // diagram strokes, just like the fraction bar and spiral.
  return (
    oval(11, 23, 10, 12, "none", pen, 3.2) +
    line("M13 5L8 45M100 18L104 16L108 25L115 4H134M57 32H139", pen, 3) +
    move(31, 20, title("=", pen, 17, 8)) +
    move(64, 9, title("1 +", pen, 30, 17)) +
    move(118, 10, title("5", pen, 12, 16)) +
    move(91, 38, title("2", pen, 13, 16))
  );
}

export function notes() {
  return move(38, 54, sketchbook(), 0, 0.94);
}

function sketchbook() {
  return (
    fade(
      0.6,
      path("M506 930L809 885L938 933L876 972L564 1039L430 986Z", "#461d2e")
    ) +
    group(
      "matrix(0.94 -0.136 0.62 0.58 520 915)",
      rect(-13, -6, 380, 201, "#84382f", 12, ink, 6) +
        rect(-7, -6, 369, 187, "#df955a", 7, ink, 3) +
        repeat(3, (i) => line(`M9 ${166 + i * 4}H353`, "#88504a", 1.6)) +
        path(
          "M0 2Q72 -14 173 5Q264 -15 354 -2V163Q275 152 175 169Q65 153 0 166Z",
          "#f8daa0",
          ink,
          3.5
        ) +
        path("M176 6Q257 -18 354 -2L353 161Q260 146 176 164Z", "#fff2c0") +
        repeat(16, (i) =>
          line(`M${15 + i * 9} 14L${14 + i * 9} 148`, "#deba7f", 0.9)
        ) +
        repeat(15, (i) => line(`M10 ${16 + i * 9}H160`, "#deba7f", 0.9)) +
        line("M174 7L177 167", "#a66342", 3.5) +
        move(17, 34, spiral(), -1, 1.12) +
        move(216, 18, goldenRatio(), -2, 0.91) +
        move(
          236,
          120,
          line(
            "M0 0L71 -19L33 17L25 6L20 20L13 6ZM14 6L71 -19L25 6M25 6L20 20",
            "#b44734",
            2.2
          )
        ) +
        path("M189 3L205 1L204 36L197 29L190 35Z", "#b63f30", "#632633", 1.7) +
        repeat(11, (i) =>
          move(
            169,
            12 + 14 * i,
            dot(0, 0, 3.3, ink) +
              dot(15, 0, 3.3, ink) +
              line("M0 0Q7 -10 15 0", ink, 3.1)
          )
        )
    ) +
    move(693, 997, fade(0.47, move(-10, 6, pencil())) + pencil(), -9, 1.14)
  );
}

export function envelope() {
  return group(
    "matrix(0.88 -0.05 0.58 0.69 957 863)",
    rect(-14, 12, 172, 111, "#6e3831", 2, ink, 2.7) +
      rect(0, 0, 172, 111, "#ffdf9a", 4, ink, 3.7) +
      path("M2 109L66 54H106L170 109Z", "#f8c679", "#864031", 2.1) +
      path("M2 14L86 85L170 14V3H2Z", "#d39157") +
      path(
        "M1 2H171V10Q171 15 166 19L92 78Q86 83 80 78L6 19Q1 15 1 10Z",
        "#ffebba",
        "#703830",
        2.6
      ) +
      line("M8 14L70 63M102 63L164 14", "#e7b77a", 1.5) +
      move(38, 11, title("Nabil Fatih", "#54212a", 96, 17)) +
      fade(0.35, dot(84, 76, 19, "#843129")) +
      dot(86, 72, 18, "#b03427", ink, 2.4) +
      dot(86, 72, 13.8, "#dc5033", "#7d2d2b", 1.7) +
      line("M71 68Q75 57 87 57M98 81L100 78", "#ff9470", 2) +
      star(86, 72, 10.5, "#ffdb87")
  );
}
