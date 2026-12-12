import { cloth, stitching } from "./clothes.ts";
import { fade, gradient, ink, line, move, paint, path, rect } from "./ink.ts";

function sandal() {
  return (
    path(
      "M-52 -49H43L48 -9Q53 5 31 8H-72Q-93 3 -77 -13L-52 -21Z",
      "#f3dfb2",
      ink,
      5
    ) +
    path("M-82 -5Q-11 0 46 -20L50 1L41 12H-77Z", "#534051", ink, 4) +
    line("M-50 -26L-38 -11M-33 -30L-25 -14", "#cea780", 3)
  );
}

export function pants() {
  return (
    gradient(
      "denim",
      ["#262433", "#383549", "#50506a", "#98716a"],
      0.96,
      0.12
    ) +
    path(
      "M793 778H1107L1113 959L1086 1149L1074 1376L955 1377L945 1014L925 1004L885 1206L866 1374L742 1368L761 1022Z",
      paint("denim"),
      ink,
      6
    ) +
    fade(
      0.54,
      path(
        "M761 937L928 898L1087 953L1067 907L1080 827L793 845ZM950 1083L1007 1155L968 1140L1001 1222L1044 1390H933Z",
        ink
      )
    ) +
    line(
      "M931 981L884 953M812 1118L866 1138M997 1224L1063 1207M869 1336L748 1329M959 1331H1076",
      "#302238",
      4
    ) +
    stitching("M1094 917L1068 1338M775 1001L747 1319", "#bd937e", 2.5) +
    move(812, 1408, sandal()) +
    move(1015, 1406, sandal())
  );
}

export function shirtHem() {
  return (
    cloth() +
    path(
      "M799 747L819 617L1087 624L1111 829L1133 936Q1078 957 966 930L911 933L750 908Z",
      paint("plaid"),
      ink,
      6
    ) +
    path(
      "M825 704L854 718L878 778L913 750L952 715L936 910Q891 924 867 908Z",
      "#e7bb8d",
      ink,
      4
    ) +
    fade(
      0.45,
      path(
        "M845 705L955 745L1026 683L1036 810L1104 847L1054 858L1096 906L1069 925L942 907L835 902L771 878Z",
        "#4d2434"
      )
    ) +
    rect(864, 896, 78, 13, "#412330", 4, ink, 3.8) +
    rect(896, 893, 26, 21, "#efb36c", 3, ink, 3.6) +
    stitching("M772 897L856 918M955 922L1104 934")
  );
}
