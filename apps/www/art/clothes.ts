import {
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
  pattern,
  rect,
  repeat,
  star,
} from "./ink.ts";
import { weave } from "./material.ts";

function flannel(id: string, transform: string) {
  const size = 68;
  const stripe =
    fade(
      0.82,
      rect(7, 0, 14, size, "#392538") +
        rect(10, 0, 2.5, size, "#925349") +
        rect(17, 0, 1.8, size, "#cb854d") +
        rect(22, 0, 2, size, "#77443a")
    ) +
    rect(29, 0, 2.2, size, "#70363a") +
    rect(48, 0, 2.4, size, "#ecad5d") +
    rect(52, 0, 3.2, size, "#ab593c") +
    rect(58, 0, 1, size, "#a3492e");
  return pattern(
    id,
    size,
    size,
    rect(0, 0, size + 1, size + 1, "#dfa565") +
      fade(
        0.74,
        rect(26, 0, 18, size, "#ffe3a2") + rect(0, 26, size, 18, "#ffe3a2")
      ) +
      stripe +
      fade(0.88, group("matrix(0 1 1 0 0 0)", stripe)) +
      rect(8, 8, 13, 13, "#302032") +
      fade(
        0.2,
        repeat(17, (i) => line(`M${i * 4} 0v68M0 ${i * 4}h68`, "#6e3631", 0.9))
      ) +
      fade(
        0.18,
        repeat(8, (i) => line(`M${i * 9} 0v68M0 ${i * 9}h68`, "#ffe4a8", 1.3))
      ),
    transform
  );
}

export function stitching(d: string, color = "#ffd789", width = 1.5) {
  return `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-dasharray="4 5" fill="none"/>`;
}

export function cloth() {
  return (
    flannel("plaid", "rotate(8) skewX(-5)") +
    flannel("sleeve", "rotate(-22) skewY(8) scale(0.94 0.86)") +
    flannel("rolled", "rotate(16) scale(0.75 0.63)") +
    flannel("far", "rotate(30) scale(0.8 0.9)") +
    gradient(
      "warmcloth",
      [
        [0, "#301c35", 0.58],
        [0.65, "#743737", 0.1],
        [1, "#ffc45c", 0.34],
      ],
      1,
      0
    ) +
    gradient(
      "fabriclight",
      [
        [0, "#fff69c", 0],
        [0.6, "#ff8629", 0.24],
        [1, "#fffeb6", 0.85],
      ],
      1,
      0
    ) +
    gradient("arm", ["#b85339", "#dc7143", "#f19c56", "#ffc86f"], 0.68, -0.65)
  );
}

export const chair = () => move(51, 64, seat(), 0, 0.93);

function seat() {
  return (
    weave("chair", "#343042", "#191924", 5) +
    gradient("chair-side", ["#55445c", "#211e31", "#18182a"], 0.8, 0.3) +
    gradient("chair-glint", ["#ba6756", "#684156", "#3a273c"], 0.2, 1) +
    path(
      "M823 458C868 397 1077 391 1180 425Q1247 444 1261 542L1288 841L1245 968L962 1014L805 817Z",
      paint("chair-side"),
      ink,
      7
    ) +
    path(
      "M821 482Q832 427 916 421L1122 423Q1214 423 1221 513L1210 592Q1181 703 1241 802Q1279 856 1210 927L974 966L799 866Z",
      paint("chair"),
      ink,
      6
    ) +
    path(
      "M944 422Q1163 398 1200 451C1232 479 1220 553 1213 583L1199 562C1216 492 1185 452 1145 447L957 450Z",
      paint("chair-glint")
    ) +
    line("M1112 414Q1235 404 1254 509L1264 590", "#ec9a52", 5) +
    line(
      "M1193 439Q1276 454 1248 787M1231 506L1230 558M1223 611L1230 696",
      "#765059",
      2.5
    ) +
    stitching("M1126 442C1248 447 1159 557 1212 725L1230 784", "#9f6960", 2.4) +
    path(
      "M794 787L1260 813L1250 960Q1236 1052 1124 1068L926 1070Z",
      "#352738",
      ink,
      6
    ) +
    path(
      "M1030 983Q1169 897 1257 964Q1286 996 1232 1037L1194 1192H1150L1167 1061L989 1117Z",
      "#242032",
      ink,
      5
    )
  );
}

export function teePrint() {
  return (
    path(
      "M-24 0Q-10 -25 0 -29L6 -11L24 -28L21 -2Q37 27 3 28Q-27 28 -24 0Z",
      "#413244",
      "#542c2c",
      1.5
    ) +
    dot(-12, 4, 3, "#ffe4aa") +
    dot(11, 4, 3, "#ffe4aa") +
    line("M-8 12Q-4 17 0 12Q5 17 9 12", "#ffe4aa", 2.5)
  );
}

export function pocket() {
  return (
    cloth() +
    path(
      "M1002 622L1068 631L1061 708L1027 722L993 698Z",
      paint("sleeve"),
      ink,
      3.8
    ) +
    fade(
      0.32,
      path("M1001 649L1065 651L1063 670L1029 688L999 663Z", "#452237")
    ) +
    path(
      "M1001 621L1069 630L1067 649L1029 658L998 642Z",
      paint("far"),
      ink,
      3.2
    ) +
    dot(1031, 647, 4.9, "#ffdc90", ink, 2.1) +
    stitching(
      "M1004 638L1029 653L1064 646M1002 651L999 695L1027 716L1055 704L1061 660"
    )
  );
}

function earpiece(angle: number, x: number, y: number, scale: number) {
  return move(
    x,
    y,
    rect(-50, -45, 72, 105, "#231b2b", 29, ink, 5) +
      oval(-7, 1, 39, 55, "#312b3c", ink, 4.7) +
      path("M-20 -50Q22 -61 37 -9Q29 -38 17 -38Q-17 -56 -28 -29Z", "#756171") +
      stitching("M-35 -19Q-20 -53 8 -40", "#917276") +
      oval(12, 2, 37, 51, paint("headphones"), ink, 4.3) +
      oval(16, 3, 28, 40, "#29263a", "#9f6150", 2.5) +
      line("M19 -37Q40 -33 44 -3M-5 24Q0 42 17 43", "#ffcb7a", 3.3) +
      star(16, 5, 14, "#d69d64") +
      star(24, -7, 4, "#ffe5a0") +
      rect(5, -57, 20, 19, "#7e5149", 5, ink, 3) +
      dot(15, -49, 5, "#cd9266", ink, 1.7),
    angle,
    scale
  );
}

export function headphones() {
  return (
    gradient(
      "headphones",
      ["#252135", "#5b4958", "#806065", "#382738"],
      0.88,
      0.35
    ) +
    path(
      "M852 494Q823 511 832 554L855 586L878 541L871 512Z",
      "#292136",
      ink,
      5
    ) +
    path(
      "M1004 491Q1039 499 1040 550L1022 578L1001 574L995 528Z",
      "#372135",
      ink,
      4
    ) +
    line("M1004 491Q1034 498 1038 541", "#f5af64", 4) +
    earpiece(-16, 862, 557, 0.64) +
    earpiece(18, 991, 561, 0.74) +
    line("M986 601Q960 659 968 707L981 745", ink, 4) +
    line("M987 602Q964 661 972 699", "#e49462", 1.3)
  );
}
