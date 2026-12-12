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

export function pocket() {
  return (
    cloth() +
    path(
      "M1022 620L1065 626L1059 685L1039 697L1016 680Z",
      paint("sleeve"),
      ink,
      3.8
    ) +
    fade(
      0.32,
      path("M1020 643L1063 645L1060 658L1041 671L1019 655Z", "#452237")
    ) +
    path(
      "M1021 619L1066 625L1064 641L1040 649L1019 635Z",
      paint("far"),
      ink,
      3.2
    ) +
    dot(1040, 638, 4.4, "#ffdc90", ink, 2.1) +
    stitching(
      "M1024 632L1040 644L1060 638M1023 645L1020 678L1039 692L1055 682L1058 651"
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
      oval(16, 3, 23, 34, paint("earcup"), "#423447", 1.8) +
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
    gradient("earcup", ["#494052", "#302e42", "#231e30"], 0.6, 0.78) +
    // The band goes around the nape. Only the two padded ends and the
    // short metal yokes come forward over the lapels.
    fade(
      0.33,
      oval(881, 563, 37, 45, "#4b2031") + oval(1014, 565, 38, 46, "#4b2031")
    ) +
    path(
      "M903 478Q865 482 855 522L863 552L883 535Q882 501 902 489Z",
      paint("headphones"),
      ink,
      4
    ) +
    path(
      "M989 477Q1026 481 1037 522L1029 552L1009 534Q1010 501 990 488Z",
      paint("headphones"),
      ink,
      4
    ) +
    line("M860 515Q872 486 897 483", "#96767a", 3.2) +
    line("M995 482Q1021 487 1032 514", "#ffcb7a", 3.2) +
    // Both cushions face the centreline. The near cup catches the light.
    group("translate(1756 0) scale(-1 1)", earpiece(13, 878, 555, 0.67)) +
    earpiece(13, 1014, 557, 0.7)
  );
}
