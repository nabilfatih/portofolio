import type { milestones } from "#www/src/content/story";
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
  oval,
  paint,
  path,
  rect,
  repeat,
} from "./ink.ts";

export type Memory = (typeof milestones)[number]["key"];

function medal(x: number, y: number, silver: boolean) {
  const rim = silver ? "#b9d1d2" : "#ffbd50";
  const core = silver ? "#7a8b9b" : "#e68031";
  const shine = silver ? "#fffcea" : "#fff2a1";
  const laurel =
    line("M4 20Q-21 17 -16 -12", rim, 2.8) +
    path("M-16 -7Q-23 -20 -10 -23Q-10 -15 -16 -7Z", rim) +
    path(
      "M-16 5Q-25 2 -25 -11Q-16 -8 -16 5M-15 4Q-16 -8 -6 -11Q-6 -2 -15 4Z",
      rim
    ) +
    path("M-6 17Q-19 18 -23 7Q-12 8 -6 17M-6 16Q-15 9 -7 2Q-3 9 -6 16Z", rim);
  return move(
    x,
    y,
    path("M-43 -108H-9L14 -19L-15 -11Z", "#bb3e32", ink, 3.8) +
      path("M-32 -108H-21L3 -21L-9 -16Z", "#ffcf7e") +
      path("M18 -108H48L14 -13L-14 -14Z", "#e55636", ink, 3.5) +
      path("M27 -108H38L5 -12H-5Z", "#fef1d4") +
      rect(-13, -42, 27, 19, rim, 5, ink, 3.2) +
      dot(0, 0, 40, core, ink, 4) +
      dot(2, -3, 38, rim, ink, 3.1) +
      dot(2, -3, 31, core, shine, 2.4) +
      move(2, -3, laurel + group("scale(-1 1)", laurel)) +
      line("M-29 -22Q-23 -34 -8 -37", shine, 2.5) +
      line("M22 18Q28 12 30 4", shine, 2.5),
    silver ? 15 : -8,
    silver ? 0.79 : 1
  );
}

function flight() {
  return (
    rect(0, 0, 200, 137, "#7abfc8") +
    dot(155, 43, 32, "#ffdf94") +
    path(
      "M-2 86Q23 50 61 85Q71 77 88 93Q110 103 104 117Q151 81 173 101Q186 75 213 86V148H-10Z",
      "#fff1d2"
    ) +
    path("M22 100L125 63L144 84L178 17Z", "#fce9b8", ink, 4.8) +
    path("M22 100L102 70L178 17L111 82L95 122L77 98Z", "#f2ac5d", ink, 4) +
    path("M95 122L111 82L137 84Z", "#b34e33", ink, 3) +
    path("M106 76L178 17L158 93Z", "#fff8da", ink, 3.5) +
    line("M33 88L64 72M20 78L32 71M128 113H177", "#fff3c9", 3)
  );
}

function regensburg() {
  return (
    rect(0, 0, 200, 140, "#f5bc76") +
    dot(132, 48, 28, "#fff0ab") +
    path("M0 79Q45 57 77 69T200 45V140H0Z", "#9f696a") +
    repeat(10, (i) =>
      move(
        i * 22 - 6,
        64 + (i % 3) * 8,
        rect(0, 0, 23, 37, i % 2 ? "#ffe59f" : "#ec9966", 0, ink, 2) +
          path("M-2 1L11 -17L26 1Z", "#bb5541", ink, 2) +
          rect(4, 8, 4, 10, ink) +
          rect(14, 8, 4, 10, ink)
      )
    ) +
    repeat(2, (i) =>
      move(
        50 + i * 25,
        12 + i * 4,
        path("M0 74V35L8 -10L17 35V74Z", "#535975", ink, 2) +
          line("M6 38V52M12 38V52", "#fcd284", 2)
      )
    ) +
    rect(0, 98, 200, 43, "#488b8e") +
    path(
      "M0 89L200 85V113H185Q170 79 149 113H127Q108 84 89 114H70Q40 82 23 115H0Z",
      "#ffc483",
      ink,
      3
    ) +
    line("M13 120H72M125 120H199M86 127H129", "#fff4ad", 2.5)
  );
}

function school() {
  return (
    rect(0, 0, 200, 140, "#28776f") +
    repeat(36, (i) => dot((i * 37) % 199, (i * 17) % 137, 0.95, "#fccf78")) +
    path(
      "M18 45Q61 34 99 59Q141 34 180 47L186 111Q144 99 99 123Q47 100 11 109Z",
      "#f0ae64",
      ink,
      4
    ) +
    path(
      "M24 33Q66 27 99 51Q128 29 173 33V96Q131 92 99 111Q57 90 24 96Z",
      "#ffebbc",
      ink,
      4
    ) +
    line(
      "M99 51V111M38 52L77 61M38 65L63 70M38 77L80 85M119 82L159 75",
      "#753e39",
      3
    ) +
    line("M118 56Q130 50 144 49M118 68L138 64", "#753e39", 2.6) +
    path("M148 32L162 32V65L155 58L148 65Z", "#c94828", ink, 2.2)
  );
}

function leaves() {
  return (
    rect(0, 0, 200, 140, "#efd7a2") +
    dot(112, 60, 47, "#ff9956") +
    path("M-10 123Q38 77 99 113Q170 62 208 96V150H-10Z", "#44937a", ink, 3) +
    path("M97 125Q26 109 26 33Q94 39 97 125Z", "#73ae74", ink, 4) +
    path("M100 97Q92 20 175 11Q181 88 100 97Z", "#398366", ink, 4) +
    line(
      "M100 141Q87 101 48 60M101 110Q111 71 155 32M75 91L58 85M129 62V43M128 63L151 60",
      ink,
      3.2
    )
  );
}

function bridge() {
  return (
    rect(0, 0, 200, 143, "#59456b") +
    repeat(4, (i) =>
      move(
        10 + i * 41,
        18 + i * 19,
        rect(5, 9, 47, 39, "#35233e", 7, ink, 3) +
          rect(0, 0, 47, 39, i % 2 ? "#ff945d" : "#70c1b2", 7, ink, 3.5) +
          line("M10 15H31M10 23H25", ink, 3)
      )
    ) +
    line(
      "M23 92Q54 131 114 108L103 101M114 108L107 119M92 25Q152 3 182 40L182 25M182 40L168 39",
      "#ffd982",
      4
    )
  );
}

function bulb() {
  return (
    rect(0, 0, 200, 143, "#315770") +
    glow("bulb-halo", "#ff9f3c", 0.9) +
    dot(101, 58, 87, paint("bulb-halo")) +
    repeat(10, (i) =>
      group(`rotate(${i * 36} 100 56)`, line("M100 3V-10", "#ffe78d", 4))
    ) +
    path(
      "M83 94C86 84 60 81 60 51C60 -5 141 -5 141 51C141 81 115 83 117 94Z",
      "#ffc551",
      ink,
      4.4
    ) +
    line("M95 96L78 47L96 59L104 41L117 60L124 48L103 97", "#fffbd4", 4.4) +
    rect(83, 92, 34, 25, "#66465b", 7, ink, 3.4) +
    rect(91, 115, 19, 9, ink, 4) +
    line("M86 103L113 99M86 111L113 107", "#e09d63", 3)
  );
}

function city() {
  return (
    rect(0, 0, 208, 142, "#76648c") +
    dot(131, 60, 37, "#f98857") +
    repeat(3, (i) =>
      path(
        `M-20 ${75 + i * 9}L59 ${34 + i * 11}L88 60L153 ${22 + i * 12}L216 58V143H-10Z`,
        ["#f1bc94", "#ab6c77"][i] ?? "#483952"
      )
    ) +
    repeat(12, (i) =>
      move(
        i * 18,
        78 + (i % 3) * 8,
        rect(-2, 0, 18, 53, i % 2 ? "#874657" : "#a15e61", 0, ink, 2) +
          rect(1, 6, 6, 11, "#ffdb8d") +
          path("M-3 -1L8 -15L17 -1Z", "#472943", ink, 2)
      )
    ) +
    repeat(2, (i) =>
      move(
        52 + i * 33,
        30 + i * 3,
        rect(0, 15, 22, 82, "#c86d51", 0, ink, 2.8) +
          path("M-3 15Q-5 -6 11 -9Q26 -7 25 15Z", "#45877c", ink, 3) +
          line("M10 -8V-18M6 25V41M15 25V41", ink, 3)
      )
    ) +
    path("M0 123Q95 104 200 112V142H-3Z", ink)
  );
}

function lantern() {
  return (
    rect(0, 0, 200, 145, "#382138") +
    glow("oil", "#ff971e", 0.95) +
    oval(100, 76, 101, 90, paint("oil")) +
    rect(0, 109, 200, 38, "#90402e", 0, ink, 4) +
    path("M79 82Q69 62 86 43V26H113V42Q131 62 119 82Z", "#fcaa42", ink, 3.5) +
    path("M94 74Q81 66 102 41Q99 49 109 59Q118 78 94 74Z", "#fffcc9") +
    path("M83 78H115Q143 98 118 117H80Q58 98 83 78Z", "#c87532", ink, 4) +
    line("M83 89Q118 94 120 84M81 107Q95 111 117 107", "#f9bf52", 3.4)
  );
}

export function postcard(key: Memory) {
  const illustrations = {
    flight,
    degree: regensburg,
    school,
    leaves,
    bridge,
    current: bulb,
    city,
    lantern,
    medals: () =>
      gradient("medals", ["#79506c", "#392c49"]) +
      rect(0, 0, 200, 140, paint("medals")) +
      medal(139, 80, true) +
      medal(73, 83, false),
  };
  return (
    clip(`card-${key}`, rect(0, 0, 200, 136, ink), illustrations[key]()) +
    fade(0.25, path("M12 0H44L123 136H96ZM49 0H60L142 136H131Z", "#fff9d8"))
  );
}
