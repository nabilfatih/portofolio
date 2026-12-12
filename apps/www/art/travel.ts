import { cloth, stitching, teePrint } from "./clothes.ts";
import {
  clip,
  dot,
  fade,
  gradient,
  ink,
  line,
  move,
  paint,
  path,
  rect,
  repeat,
} from "./ink.ts";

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

// The outside silhouette keeps its volume. The buttons and centre of
// the T-shirt travel across it as the ribcage turns, independently of the hips.
export function torso() {
  const shape =
    "M870 484Q908 459 964 471L1019 486Q1060 497 1087 520Q1107 543 1101 597L1084 680L1081 766L1092 822L1089 874L1096 906Q1052 921 999 912L950 919L903 916Q845 923 794 904L799 847L794 831L807 755L803 692L789 603Q779 541 807 516Q836 496 870 484Z";
  return (
    cloth() +
    path(shape, paint("plaid"), ink, 5.1) +
    clip(
      "sides",
      path(shape, ink),
      rect(776, 450, 350, 490, paint("warmcloth")) +
        fade(
          0.52,
          path(
            "M783 535L834 569L844 629L822 610L851 702L834 667L840 754L812 815L851 787L819 850L846 935L779 910ZM1104 543L1066 614L1065 679L1046 722L1065 709L1055 777L1084 842L1054 819L1068 905L1117 924Z",
            "#452237"
          )
        ) +
        fade(
          0.31,
          path(
            "M800 799L856 745L901 751L983 789L1045 802L983 806L1075 843L1027 874L906 851L805 899L832 848L800 862Z",
            "#59303c"
          )
        ) +
        path(
          "M1040 495L1082 493L1123 559L1097 700L1077 661L1090 570L1080 526Z",
          paint("fabriclight")
        ) +
        line(
          "M819 543Q842 573 831 628M807 642L819 674M1068 587Q1061 639 1078 659M1071 691L1065 723M806 810L833 783M1064 798L1093 841M796 893Q931 915 1096 893",
          "#683038",
          3
        ) +
        stitching(
          "M800 899Q925 919 1092 898M812 765L812 706M1071 753L1068 690",
          "#ffcf7e",
          1.9
        )
    ) +
    line(
      "M1019 486Q1077 504 1091 529L1097 548M1090 843L1089 882",
      "#ffd479",
      4.1
    )
  );
}

function standingCollar() {
  return (
    path(
      "M864 509L871 479Q929 446 1012 474L1028 507L988 550H892Z",
      "#492432",
      ink,
      4
    ) +
    path(
      "M909 445L982 443L985 491Q988 506 1009 517Q953 592 880 522Q906 508 908 485Z",
      "#e8874f",
      ink,
      4.2
    ) +
    path(
      "M910 453L983 448L983 478Q968 503 944 510Q926 509 914 502L897 512L906 494Z",
      "#ac4939"
    ) +
    path("M977 491Q977 511 961 526L997 514Q984 509 977 491Z", "#ffbb65") +
    line("M890 519L917 528M976 522L989 515", "#a74d38", 2.4) +
    line("M981 465L984 492L989 502", "#ffce72", 3.1)
  );
}

function lapels() {
  const cotton =
    "M876 511Q915 538 944 538Q984 538 1010 511L995 618L999 731L1004 862L999 889Q958 904 882 889L894 714L887 620Z";
  return (
    cloth() +
    standingCollar() +
    gradient("ecru", ["#b48676", "#f5d9a8", "#ffedbf"], 0.85, 0.17) +
    path(cotton, paint("ecru"), ink, 4.3) +
    clip(
      "chest",
      path(cotton, ink),
      path(
        "M872 564L946 615L916 607L953 662L927 636L977 718L947 697L959 727L905 690L862 758ZM867 797L952 823L928 818L981 845L945 842L985 876L924 866L859 891Z",
        "#cea382"
      ) +
        path(
          "M876 823L907 834L918 858L948 879L911 864L891 864L857 885Z",
          "#ba866a"
        ) +
        path(
          "M928 569Q992 581 1007 523L1027 584L1008 667L967 689L987 646L970 652L1001 554Z",
          "#e3b58a"
        ) +
        line(
          "M876 520Q947 591 1015 516M943 851L965 858M977 733L986 719",
          "#af7057",
          3
        ) +
        stitching("M881 531Q945 596 1010 528", "#c48463", 1.9) +
        line("M878 516Q948 580 1012 515M952 888L990 883", "#fff3d4", 3.5) +
        move(945, 648, teePrint(), -4, 0.92)
    ) +
    rect(880, 887, 128, 16, "#472735", 4, ink, 3.8) +
    rect(929, 886, 32, 20, "#d69d63", 4, ink, 3.4) +
    line("M935 890H955", "#ffe3a2", 2.3) +
    path(
      "M887 487Q897 551 894 643L888 769L876 908L862 908L870 770L879 644L865 531Z",
      paint("plaid"),
      ink,
      3.8
    ) +
    path(
      "M1004 493Q990 543 992 623Q990 761 1005 913L1020 910Q1007 708 1008 635L1023 541Z",
      paint("plaid"),
      ink,
      4.2
    ) +
    stitching("M885 614L879 760L871 896M1001 635L1012 901") +
    repeat(4, (i) =>
      dot(1000 + i * 2.7, 643 + 71 * i, 5.7, "#ffde98", ink, 2.4)
    ) +
    path(
      "M902 466L862 483L838 537L863 536L857 561L898 632Q885 531 902 466Z",
      paint("far"),
      ink,
      4.2
    ) +
    path(
      "M989 465L1022 478L1045 527L1024 535L1035 555L989 627Q1009 523 989 465Z",
      paint("sleeve"),
      ink,
      4.3
    ) +
    fade(
      0.55,
      path(
        "M900 477L870 518L873 541L863 561L897 616ZM995 486L1018 529L1015 543L1025 556L992 610Z",
        "#5a2c39"
      )
    ) +
    line("M999 470L1022 478L1043 522M1001 559L991 611", "#ffce77", 3.5) +
    stitching("M859 535L870 533L864 560L892 608M1026 534L1030 555L994 609")
  );
}

// The desk is to his right. Start with the shirt turned toward the monitor.
export const placket = () => move(-17, 0, lapels());
