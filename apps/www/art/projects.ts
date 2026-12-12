import type { ProjectId } from "#www/src/content/work";
import {
  clip,
  dot,
  fade,
  glow,
  gradient,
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
import { timber } from "./material.ts";

const bone = "#fff0bd";
const orange = "#f69b4c";

function backdrop(a: string, b: string) {
  const pick = random(823);
  return (
    gradient("stage", [a, b], 0.51, 0.87) +
    rect(-10, -10, 420, 265, paint("stage")) +
    repeat(48, () =>
      fade(
        n(pick(0.19, 0.63)),
        dot(pick(0, 400), pick(0, 245), pick(0.4, 1.9), bone)
      )
    )
  );
}

function orbit() {
  const circle = Math.PI * 2;
  const point = (u: number, v: number) => {
    const radius = 1 + 0.43 * Math.cos(v);
    const x = radius * Math.cos(u);
    const y = radius * Math.sin(u);
    const z = 0.43 * Math.sin(v);
    return [
      n(78 * (x * 0.88 - y * 0.32 - z * 0.365)),
      n(78 * (x * 0.48 + y * 0.55 + z * 0.762)),
    ];
  };
  const wire = (
    loop: (i: number) => readonly number[],
    count: number,
    tint: string,
    weight: number
  ) =>
    line(
      `M${repeat(count + 1, (i) => `${loop((i / count) * circle).join(" ")} `)}`,
      tint,
      weight
    );
  return (
    repeat(31, (i) =>
      wire(
        (u) => point(u, (i * circle) / 31),
        72,
        i < 16 ? "#63b5b3" : "#84d8be",
        1.3
      )
    ) +
    repeat(45, (i) =>
      wire(
        (v) => point((i * circle) / 45, v),
        33,
        i < 24 ? "#c8eed2" : "#7bcfc5",
        1.4
      )
    ) +
    move(
      0,
      0,
      oval(0, 0, 151, 35, "none", "#f9bd77", 3.1) +
        dot(118, -22, 8, "#fb8648", "#ffeec0", 2.4) +
        dot(-147, 7, 5, "#f0a563"),
      -27
    )
  );
}

function nakafa() {
  return (
    backdrop("#13313e", "#344565") +
    fade(
      0.15,
      repeat(19, (i) => line(`M0 ${i * 20}H400M${i * 24} 0V245`, bone))
    ) +
    glow("turquoise", "#48a599", 0.48) +
    oval(205, 129, 196, 129, paint("turquoise")) +
    move(198, 126, orbit(), -4, 1.07) +
    star(97, 52, 16, bone) +
    star(287, 183, 12, bone) +
    star(102, 177, 6, bone) +
    move(288, 168, path("M0 0L42 19L25 25L19 43Z", bone, ink, 3.8), 6, 0.85)
  );
}

function grandmother() {
  const skin = "#d9945b";
  return move(
    226,
    89,
    dot(0, -65, 30, "#786165", ink, 3.5) +
      line("M-18 -81Q-5 -97 16 -87", "#ce9d77", 2.7) +
      line("M-28 -60L38 -84", bone, 3.4) +
      dot(38, -84, 5.6, orange, ink, 2) +
      path(
        "M-36 52Q-82 57 -87 100L-92 148H92Q88 83 65 66Q48 53 24 52Z",
        "#473849",
        ink,
        4
      ) +
      path("M-39 49L-12 99L22 63L9 41Z", skin, ink, 3) +
      path("M-55 54Q-20 58 -15 87L-6 145H-49Z", "#ac3a2a", ink, 4) +
      repeat(6, (i) => star(-37 + i * 1.6, 71 + 11 * i, 4, "#ec9850")) +
      dot(0, -1, 65, "#624a50", ink, 4.2) +
      oval(-7, 1, 55, 60, skin, ink, 3.6) +
      path("M-55 -29Q-84 0 -43 37L-21 56Q-63 54 -63 12Z", "#ffcb70") +
      path(
        "M-65 -12Q-77 -66 -10 -72Q56 -77 65 -9Q43 -11 34 8Q18 -18 13 -46Q-22 -26 -56 -28L-65 -12Z",
        "#46333e",
        ink,
        3
      ) +
      line(
        "M-59 -38Q-23 -37 11 -56Q26 -43 30 -28M-30 -57Q-5 -60 7 -65M18 -59Q46 -49 48 -29",
        "#ac8676",
        2.8
      ) +
      path("M34 10Q50 -17 59 7Q63 16 46 27L37 24Z", skin, ink, 3) +
      dot(49, 27, 6, orange, ink, 2) +
      line("M-58 -6Q-47 -13 -35 -7M-6 -6Q6 -14 22 -6", ink, 3) +
      oval(-42, 10, 19, 17, "none", ink, 3) +
      oval(6, 10, 23, 18, "none", ink, 3) +
      line(
        "M-23 8L-17 8M28 5L42 1M-22 8L-29 21L-20 23M-35 33Q-18 46 -1 32",
        ink,
        2.5
      ) +
      dot(-41, 10, 4, ink) +
      dot(3, 10, 4, ink) +
      line("M-56 4Q-50 -2 -39 0M-9 5Q-4 -1 4 0M-44 17L-41 19", bone, 2) +
      line(
        "M-45 30L-40 36M1 27L9 25M-11 46L-20 47M-37 -21L-16 -23",
        "#874331",
        2
      ) +
      repeat(3, (i) => dot(-4 + i * 3, 98 + i * 17, 4.5, orange, ink, 1.6)),
    0,
    0.9
  );
}

function studio() {
  return (
    timber() +
    rect(0, 0, 400, 250, paint("upright")) +
    repeat(10, (i) => line(`M${i * 44} -4V246`, "#5a2926", 3.8)) +
    rect(85, -7, 235, 213, "#652e28", 8, ink, 5) +
    repeat(14, (i) =>
      repeat(8, (j) =>
        move(
          105 + i * 15.3,
          17 + j * 26,
          oval(0, 0, 6, 12, "#8c4135"),
          i % 2 ? 25 : -25
        )
      )
    ) +
    fade(0.64, rect(0, 0, 400, 245, "#1d1025")) +
    grandmother() +
    rect(0, 190, 420, 80, paint("darkwood"), 0, ink, 4) +
    glow("amber", "#ffa322", 0.78) +
    dot(103, 153, 167, paint("amber")) +
    oval(101, 213, 50, 8, "#642822") +
    path(
      "M84 178Q69 158 89 146L89 119H111L112 145Q132 163 115 178Z",
      "#ffb33f",
      ink,
      3.3
    ) +
    path(
      "M100 173Q83 165 103 141Q102 149 108 155Q117 166 100 173Z",
      "#fffbd1"
    ) +
    path("M87 176H114Q141 191 117 211H85Q53 194 87 176Z", "#db873c", ink, 3.3) +
    line("M81 187Q104 192 119 185M76 197L82 200", bone, 2.7) +
    star(73, 134, 9, bone)
  );
}

function consoleWork() {
  return (
    backdrop("#412e54", "#915465") +
    move(
      43,
      38,
      rect(5, 6, 310, 175, "#211a31", 17, ink, 4) +
        rect(0, 0, 310, 175, "#fff0c9", 17, ink, 4) +
        line("M2 32H308", ink, 3.2) +
        repeat(3, (i) =>
          dot(19 + i * 16, 17, 4.5, i === 2 ? "#4d876b" : "#db6550", ink, 1.6)
        ) +
        move(91, 13, title("Strategy Console", ink, 129, 14)) +
        rect(17, 48, 70, 111, "#634664", 8, ink, 2.5) +
        repeat(4, (i) =>
          rect(27, 59 + 24 * i, 53, 14, i === 0 ? "#faac53" : "#b77a78", 4)
        ) +
        repeat(6, (i) =>
          rect(
            106 + i * 30,
            134 - i * 11,
            21,
            19 + i * 11,
            i % 2 ? "#428679" : "#66aa95",
            2,
            ink,
            2.6
          )
        ) +
        line("M102 97L141 76L166 90L203 59L227 69L284 44", "#9d3e2f", 4.4) +
        dot(283, 44, 7, "#ffbe53", ink, 3.3),
      -2
    ) +
    move(
      297,
      161,
      dot(0, 0, 39, "#ffb35a", ink, 4.1) +
        dot(0, 0, 26, "#f48242", "#ffe6a2", 3.4) +
        line("M29 26L64 58", ink, 13) +
        line("M29 26L64 58", orange, 6.8) +
        star(-3, 1, 19, bone)
    )
  );
}

function aksara() {
  return (
    backdrop("#b76544", "#e7a65d") +
    move(137, 113, rect(-69, -80, 158, 174, "#7f4030", 6, ink, 4), -14) +
    move(
      199,
      114,
      rect(-84, -95, 168, 190, "#fff1c8", 6, ink, 4) +
        rect(-72, -84, 144, 167, "none", 3, "#e29655", 2) +
        move(-45, -59, title("Aa", ink, 90, 60)) +
        move(-51, 16, title("Aksara", ink, 102, 25)) +
        line("M-38 59H38", "#b35134", 3),
      7
    ) +
    move(
      298,
      163,
      path(
        "M-22 13L-34 68L-10 57L-4 74L14 33L38 64L43 47L66 48L29 0Z",
        "#ae2e32",
        ink,
        3.2
      ) +
        dot(0, 0, 42, "#d34831", ink, 4) +
        dot(0, 0, 34, "#ab352a", "#fe8546", 2.7) +
        line("M-15 0L-3 12L19 -15", bone, 7),
      -15,
      0.94
    ) +
    star(70, 60, 15, bone) +
    star(320, 73, 11, bone)
  );
}

function nina() {
  return (
    backdrop("#47429a", "#bd7586") +
    move(
      218,
      117,
      path(
        "M-134 0C-134 -108 117 -124 117 -4Q117 89 2 82L-64 111L-49 74Q-134 60 -134 0Z",
        "#533c6d",
        ink,
        4.2
      ) +
        path(
          "M-137 -9C-137 -117 113 -133 113 -13Q113 80 -2 73L-72 104L-54 66Q-137 51 -137 -9Z",
          "#fff2c5",
          ink,
          4.2
        ) +
        move(
          -13,
          -12,
          repeat(8, (i) =>
            move(0, 0, oval(0, -25, 17, 31, "#ec8956", ink, 3.5), i * 45)
          ) +
            dot(0, 0, 38, "#ffcc6c", ink, 3.7) +
            oval(-14, -4, 4, 8, ink) +
            oval(14, -4, 4, 8, ink) +
            line("M-9 13Q1 23 10 13", ink, 3.6)
        )
    ) +
    move(81, 70, star(0, 0, 32, "#ffb84c") + star(0, 0, 17, bone)) +
    move(310, 178, star(0, 0, 42, "#ffcf6a") + star(24, -19, 15, bone)) +
    star(139, 209, 8, bone)
  );
}

function construction() {
  return (
    backdrop("#294f74", "#348ca5") +
    fade(
      0.17,
      repeat(24, (i) => line(`M${i * 19} 0v251M0 ${i * 17}H422`, bone, 1.5))
    ) +
    line(
      "M60 226L125 47L222 27L292 70L328 220M202 81H392M281 102V213M336 43V211",
      "#7bb9c6",
      2
    ) +
    move(
      103,
      43,
      rect(0, 0, 25, 206, "#dc7b3b", 2, ink, 3.6) +
        repeat(6, (i) =>
          path(`M2 ${i * 34}l21 17l-21 17Z`, "#fac65c", ink, 2)
        ) +
        line("M-50 35L10 -20L193 34", ink, 4) +
        rect(-72, 27, 290, 24, orange, 1, ink, 3.8) +
        repeat(12, (i) =>
          path(`M${-70 + i * 24} 29l12 20l12 -20Z`, "#ffe68f", ink, 2.2)
        ) +
        rect(1, 44, 67, 53, "#ed8438", 3, ink, 4.2) +
        rect(13, 52, 45, 33, "#f6deb3", 3, ink, 3.1) +
        line("M39 54V84M182 50V103M173 102L182 93L193 102", ink, 3.3)
    ) +
    move(
      284,
      162,
      rect(-50, -13, 102, 65, "#fcb354", 3, ink, 4) +
        line("M-45 21H47M-13 22V50M17 0V19", "#83442d", 3),
      4
    ) +
    clip(
      "blueprint",
      rect(0, 0, 400, 250, ink),
      path("M0 214H168V232H388V201H435V264H-9Z", "#223248", ink, 3)
    )
  );
}

export const posters = {
  nakafa,
  "nenek-sukahati": studio,
  "strategy-console": consoleWork,
  "aksara-system": aksara,
  "nina-tutor": nina,
  buildledger: construction,
} satisfies Record<ProjectId, () => string>;
