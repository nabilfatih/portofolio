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
  pattern,
  random,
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
      rect(7, 0, 17, size, "#432739") +
        rect(10, 0, 2.5, size, "#925349") +
        rect(17, 0, 1.8, size, "#cb854d") +
        rect(22, 0, 2, size, "#77443a")
    ) +
    rect(29, 0, 2.2, size, "#70363a") +
    rect(48, 0, 2.4, size, "#ecad5d") +
    rect(52, 0, 4, size, "#af5334") +
    rect(58, 0, 1, size, "#a3492e");
  return pattern(
    id,
    size,
    size,
    rect(0, 0, size + 1, size + 1, "#e49853") +
      fade(
        0.61,
        rect(26, 0, 18, size, "#ffe3a2") + rect(0, 26, size, 18, "#ffe3a2")
      ) +
      stripe +
      fade(0.88, group("matrix(0 1 1 0 0 0)", stripe)) +
      rect(8, 8, 15, 15, "#302032") +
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

const fold = "#492138";
const edge = "#281b25";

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

function collar() {
  return (
    path(
      "M837 506L877 459L977 463L1031 488L1060 516L997 578L925 605L851 553Z",
      "#4d2a35",
      ink,
      5
    ) +
    path(
      "M900 410L993 413Q985 485 1014 505L1026 537L997 585L920 611L858 551L874 522Q902 489 900 410Z",
      "#e6854e",
      ink,
      5
    ) +
    path(
      "M900 432L991 429L992 479Q962 512 927 518L897 494L881 522L892 486Z",
      "#aa4735"
    ) +
    path(
      "M898 465L898 495L878 530L912 549L931 567L889 552L865 537L889 505Z",
      "#ce603b"
    ) +
    line("M982 452Q981 483 988 498L1004 512", "#ffc465", 4) +
    path(
      "M990 470Q991 533 947 571Q972 566 989 555L1015 513Q996 506 990 470Z",
      "#ffb858"
    ) +
    line(
      "M890 531Q905 536 913 544M943 547Q960 535 974 534M995 525L976 557",
      "#aa4735",
      2.6
    )
  );
}

function tee() {
  return (
    gradient("tee", ["#a77465", "#f7dfb3", "#ffe7b5"], 0.85, 0.28) +
    path(
      "M842 513Q877 566 920 570Q966 577 1007 523L1066 677L1019 854L960 881Q917 901 861 884L816 848Z",
      paint("tee"),
      edge,
      4
    ) +
    path(
      "M833 582L914 649L879 648L936 735L916 680L968 724L944 792L817 812Z",
      "#cf9e80"
    ) +
    path(
      "M835 786L896 816L855 808L892 842L934 817L916 844L983 815L956 867L888 888L842 866Z",
      "#e3b48b"
    ) +
    line(
      "M846 793L873 811M905 861Q935 864 959 849M851 835L878 851",
      "#b27658",
      2.5
    ) +
    line("M861 563Q935 659 1016 555M875 678Q880 690 890 696", "#b5795c", 3.1) +
    line("M886 588Q934 627 1009 556", "#8d5c50", 2.4) +
    move(
      903,
      680,
      path(
        "M-24 0Q-10 -25 0 -29L6 -11L24 -28L21 -2Q37 27 3 28Q-27 28 -24 0Z",
        "#413244",
        "#542c2c",
        1.5
      ) +
        dot(-12, 4, 3, "#ffe4aa") +
        dot(11, 4, 3, "#ffe4aa") +
        line("M-8 12Q-4 17 0 12Q5 17 9 12", "#ffe4aa", 2.5),
      10,
      0.83
    )
  );
}

function leftPanel() {
  const silhouette =
    "M865 492Q807 505 770 532Q746 562 757 625Q776 700 773 775L778 865Q812 878 870 886L864 706Q849 595 865 492Z";
  return (
    path(silhouette, paint("far"), edge, 5.5) +
    clip(
      "far-panel",
      path(silhouette, ink),
      rect(694, 480, 215, 420, paint("warmcloth")) +
        fade(
          0.54,
          path(
            "M761 527L845 616L807 600L840 639L828 674L816 649L831 728L852 810L667 797L709 531Z",
            fold
          )
        ) +
        line(
          "M794 544Q829 565 836 592M781 625L801 682M854 640L869 810",
          edge,
          3.8
        ) +
        stitching("M854 604L865 871L784 858")
    ) +
    path(
      "M862 483Q830 488 800 521L808 574L838 569L827 605L865 689Q851 581 871 536Z",
      paint("sleeve"),
      ink,
      4
    ) +
    fade(
      0.42,
      path(
        "M862 494Q820 524 810 552L809 574L838 569L827 605L865 689Q851 581 871 536Z",
        fold
      )
    ) +
    line("M823 561L841 563L851 580", edge, 2.7)
  );
}

function rightPanel() {
  const silhouette =
    "M1013 487Q1034 503 1095 522L1141 545Q1116 668 1128 738L1118 907Q1044 909 933 887Q933 801 939 753L963 643L984 578Z";
  return (
    path(silhouette, paint("plaid"), edge, 5.5) +
    clip(
      "near-panel",
      path(silhouette, ink),
      rect(913, 479, 271, 469, paint("warmcloth")) +
        fade(
          0.55,
          path(
            "M960 520L1026 561L1078 573L1044 630L1079 617L1043 656L1056 674L1036 724L1093 655L1089 757L1168 765L1208 916H899V727L1002 706L973 679L991 652L949 625Z",
            fold
          )
        ) +
        line(
          "M1080 576Q1044 628 1052 684M1081 626L1061 642M1060 675L1080 648M966 661Q956 740 944 794",
          "#642e2d",
          3
        ) +
        stitching("M974 660Q959 740 951 794") +
        path(
          "M992 648L1068 661L1057 743L1019 759L979 727Z",
          paint("sleeve"),
          ink,
          3.4
        ) +
        path(
          "M992 649L1069 660L1066 677L1023 682L990 665Z",
          paint("far"),
          ink,
          3
        ) +
        dot(1026, 670, 4.7, "#ffdc90", ink, 2) +
        stitching("M997 662L1025 676L1064 674") +
        dot(966, 696, 6.6, "#693436", ink, 1.9) +
        line("M964 694L968 697M967 692L965 699", "#edb778", 1.5)
    ) +
    path(
      "M1009 491Q1045 496 1057 520L1053 583L1025 588L1040 608L957 684Q981 587 992 545Z",
      paint("far"),
      ink,
      4.8
    ) +
    fade(
      0.4,
      path("M1007 496L1041 559L1009 593L1024 602L967 660L989 537Z", fold)
    ) +
    stitching("M1049 520L1045 575L1010 581L1029 609L969 663") +
    line("M1011 493Q1049 499 1056 520L1055 572M1063 518L1108 531", "#ffd773", 6)
  );
}

export function torso() {
  return cloth() + collar() + tee() + leftPanel() + rightPanel();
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
      "M838 503Q804 514 810 576L848 615L867 552L864 521Z",
      "#292136",
      ink,
      5
    ) +
    path(
      "M1018 498Q1058 508 1062 570L1047 595L1013 593L1003 538Z",
      "#372135",
      ink,
      4
    ) +
    line("M1018 498Q1055 504 1060 559", "#f5af64", 4) +
    earpiece(-19, 849, 567, 0.75) +
    earpiece(21, 1003, 577, 0.9) +
    line("M994 627Q964 670 972 709L982 747", ink, 4) +
    line("M995 628Q968 676 975 700", "#e49462", 1.3)
  );
}

export function buttonLine(x: number, y: number) {
  const pick = random(965);
  return repeat(3, (i) =>
    dot(x + pick(-2, 3), y + 22 * i, 4.4, "#ffe5a6", ink, 1.9)
  );
}
