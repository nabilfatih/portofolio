import type { Point } from "#www/src/world/geometry";
import { keyPlane, project } from "#www/src/world/geometry";
import {
  clip,
  fade,
  gradient,
  ink,
  line,
  n,
  oval,
  paint,
  path,
  random,
  rect,
  repeat,
} from "./ink.ts";
import { timber } from "./material.ts";

const slab =
  "M-268 605L1426 733Q1446 734 1456 746L1567 912Q1582 933 1549 940L-263 1131Z";

function grain() {
  const pick = random(7998);
  return (
    repeat(96, (i) => {
      const x = n(pick(-232, 1308));
      const y = n(pick(629, 1090));
      const w = n(pick(79, 634));
      const dy = n(((852 - y) * w) / 2320);
      const bend = n(pick(-9, 9));
      const curve = `M${x} ${y} q${w / 3} ${n(dy / 2 + bend)} ${w} ${dy}`;
      return fade(
        n(pick(0.13, 0.51)),
        path(
          `${curve}q-${w * 0.52} ${n(-dy / 2 + pick(-4, 3))} -${w} ${-dy}Z`,
          i % 3 ? "#703327" : "#ffdc84"
        )
      );
    }) +
    repeat(5, (i) => {
      const y = 666 + i * 91;
      const end = 755 + i * 40;
      return (
        line(`M-250 ${y}L1591 ${end}`, "#612a28", 3.4) +
        line(`M-250 ${y + 4}L1591 ${end + 2}`, "#ffca6c", 1.9)
      );
    }) +
    line(
      "M674 859Q810 851 861 861T947 862Q987 852 1136 851M769 858Q863 882 938 870T1108 860M682 864Q754 863 827 875T1003 871",
      "#86432a",
      1.8
    ) +
    oval(906, 865, 15, 2, "#5b2225")
  );
}

function deskShadow() {
  return (
    fade(
      0.44,
      path(
        "M-240 585L472 651L355 708L709 683L987 694L688 834L1116 818L1414 753L1396 793L1330 834L1045 869L583 1037L-237 1112Z",
        "#472138"
      )
    ) +
    fade(
      0.37,
      path(
        "M902 693L824 757L889 737L777 811L631 788L709 829L533 852L457 785L-252 798V560Z",
        "#27192a"
      )
    ) +
    fade(
      0.45,
      path(
        "M1478 819L1068 927L1353 864L853 1080L815 1114L1692 1056Z",
        "#562439"
      )
    ) +
    fade(
      0.54,
      path("M1392 762L970 871L1176 864L936 932L1427 845Z", "#43223a")
    ) +
    fade(0.38, oval(1337, 825, 178, 38, "#431833")) +
    fade(0.45, oval(840, 810, 322, 37, "#51283e")) +
    path("M1295 735L1172 805L1402 741Z", "#ffcb67")
  );
}

export function desktop() {
  return (
    timber() +
    gradient(
      "sun-slab",
      [
        [0, "#321933", 0.75],
        [0.48, "#953b2a", 0.1],
        [0.87, "#ffb02c", 0.4],
        [1, "#fff39c", 0.6],
      ],
      1,
      0
    ) +
    path("M136 1017L1364 981L1356 1231H144Z", paint("walnut"), ink, 6) +
    fade(0.65, path("M132 1016L1219 975L1241 1230H145Z", "#301727")) +
    line("M161 1181L1234 1068M161 1189L1234 1076", "#5d3231", 2.4) +
    path(
      "M-238 1087L1567 917L1567 968Q1560 985 1537 985L-238 1194Z",
      paint("darkwood"),
      ink,
      6
    ) +
    path("M1218 1013L1482 983L1470 1216H1242Z", paint("upright"), ink, 6) +
    path("M1231 1021L1439 1002L1434 1202L1270 1211Z", paint("walnut"), ink, 4) +
    path("M1216 1012L1482 983L1481 1008L1223 1148Z", "#41212b") +
    line("M-229 1178L1526 979Q1564 977 1567 958", "#a05a34", 3) +
    path(slab, paint("oak"), ink, 7) +
    clip(
      "slab",
      path(slab, ink),
      rect(-250, 600, 1838, 601, paint("sun-slab")) +
        grain() +
        deskShadow() +
        fade(0.54, path("M1354 685L1536 706L665 1043L333 1070Z", "#ffc04e")) +
        fade(0.35, path("M1637 786L1642 845L1111 1000L938 1018Z", "#ffcb52")) +
        line("M-224 1123L1543 934Q1574 931 1560 911L1448 743", "#ffd77a", 5) +
        line("M1177 718L1421 738Q1445 738 1453 755L1544 895", "#ffdd7d", 5)
    )
  );
}

const rows = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
  [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1, 1],
];

function plane(x: number, z: number, rise: number): Point {
  return project(keyPlane(x, z, rise)).map(n) as [number, number];
}

function keycap(
  u: number,
  v: number,
  w: number,
  d: number,
  from: number,
  to: number,
  face: string,
  top: string,
  stroke: number
) {
  const a = plane(u, v, to);
  const b = plane(u + w, v, to);
  const c = plane(u + w, v + d, to);
  const e = plane(u, v + d, to);
  return (
    path(
      `M${e}L${c}L${b}L${plane(u + w, v, from)}L${plane(u + w, v + d, from)}L${plane(u, v + d, from)}Z`,
      face,
      ink,
      stroke
    ) +
    path(`M${a}L${b}L${c}L${e}Z`, top, ink, stroke) +
    line(
      `M${e}L${plane(u, v + d, from)}M${c}L${plane(u + w, v + d, from)}`,
      ink,
      stroke * 0.65
    )
  );
}

export function keyboard() {
  const caps = rows
    .toReversed()
    .map((row, j) => {
      let x = 0;
      return row
        .toReversed()
        .map((width, i) => {
          const u = 0.025 + x * 0.0635;
          x += width;
          const accent =
            (j === 4 && i === row.length - 1) || (j === 2 && i === 0);
          const dark = (i === 0 || width > 1.3) && width < 5;
          const colors = dark
            ? (["#946055", "#e6b874"] as const)
            : (["#c88a58", "#fff2c5"] as const);
          return keycap(
            u,
            0.038 + j * 0.185,
            width * 0.0635 - 0.006,
            0.16,
            0.014,
            0.025,
            accent ? "#a35137" : colors[0],
            accent ? "#f78048" : colors[1],
            1.25
          );
        })
        .join("");
    })
    .join("");
  return (
    fade(
      0.7,
      path(
        `M${plane(0, 0, 0)}L${plane(1, 0, 0)}L${plane(1, 1.02, 0)}L${plane(-0.02, 1.02, 0)}Z`,
        ink
      )
    ) +
    keycap(0, 0, 1, 1, 0, 0.014, "#99563c", "#53404b", 3.3) +
    line(`M${plane(0, 1, 0.012)}L${plane(1, 1, 0.012)}`, "#fdb966", 3.3) +
    caps
  );
}

export function keyboardShadow() {
  return fade(
    0.56,
    path(
      "M575 749Q598 730 645 731L719 721L730 742L688 759L618 774L586 766ZM753 824L804 790L1020 786L1134 780Q1121 814 1080 820L932 818L819 828Z",
      "#542f32"
    )
  );
}
