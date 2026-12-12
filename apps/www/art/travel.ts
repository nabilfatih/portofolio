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

// The overlap at each knee stays inside the trouser outline as it bends.
export function farLeg() {
  return (
    gradient("denim", ["#252133", "#353447", "#50445a"], 0.96, 0.12) +
    path(
      "M814 781H960L949 918L927 1061Q911 1126 857 1117Q808 1112 806 1067Z",
      paint("denim"),
      ink,
      5
    ) +
    fade(
      0.54,
      path(
        "M808 933L927 885L951 941L948 814L821 840ZM807 1010L914 979L847 1019L864 1045L813 1071Z",
        ink
      )
    ) +
    line("M927 986L884 953M818 1037L859 1027M870 1084L904 1060", "#302238", 4) +
    stitching("M822 939L815 1031", "#bd937e", 2.5)
  );
}

export function farCalf() {
  return (
    gradient("shin", ["#29263c", "#53455b"], 1, 0) +
    path(
      "M816 1052Q873 1019 916 1061L899 1215L866 1374L757 1368L785 1164Z",
      paint("shin"),
      ink,
      5
    ) +
    fade(
      0.62,
      path(
        "M785 1164L883 1119L819 1173L862 1239L814 1210L784 1356L760 1361Z",
        ink
      )
    ) +
    line("M813 1118L861 1136M871 1330L766 1325", "#302238", 4) +
    stitching("M813 1101L765 1319", "#bd937e", 2.4) +
    move(812, 1408, sandal())
  );
}

export function nearLeg() {
  return (
    gradient("denim", ["#363449", "#50506a", "#98716a"], 0.96, 0.12) +
    path(
      "M922 778H1077L1089 945L1071 1081Q1054 1113 1011 1114Q962 1113 958 1083L935 985Z",
      paint("denim"),
      ink,
      5
    ) +
    fade(
      0.46,
      path(
        "M948 995L952 895L1085 948L1051 912L1073 827L927 843ZM973 1083L1043 1012L971 1047Z",
        ink
      )
    ) +
    line("M1003 935L971 998M985 1091L1031 1065", "#302238", 4) +
    stitching("M1074 917L1061 1058", "#bd937e", 2.5)
  );
}

export function nearCalf() {
  return (
    gradient("shin", ["#363449", "#51526a", "#98716a"], 0.96, 0.12) +
    path(
      "M966 1057Q1002 1016 1070 1051L1078 1155L1063 1376L962 1377L951 1197Z",
      paint("shin"),
      ink,
      5
    ) +
    fade(
      0.54,
      path("M963 1112L1021 1170L978 1155L996 1255L1041 1365H963L954 1201Z", ink)
    ) +
    line("M1001 1224L1063 1207M964 1331H1063", "#302238", 4) +
    stitching("M1069 1138L1058 1338", "#bd937e", 2.5) +
    move(1015, 1406, sandal())
  );
}

export function shirtHem() {
  return (
    cloth() +
    path(
      "M812 767L794 571Q795 516 864 497L1000 491Q1088 506 1084 598L1072 739L1076 826L1091 933Q1048 938 965 922L912 923L792 903Z",
      paint("plaid"),
      ink,
      6
    ) +
    fade(0.44, path("M799 559L820 656L805 621L833 741L833 867L804 790Z", ink)) +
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
    stitching("M803 892L858 906M955 916L1074 928")
  );
}
