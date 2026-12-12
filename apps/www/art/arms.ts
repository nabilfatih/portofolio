import { cloth, stitching } from "./clothes.ts";
import {
  clip,
  fade,
  gradient,
  group,
  ink,
  line,
  move,
  paint,
  path,
  rect,
} from "./ink.ts";

const deep = "#4e2631";
const crease = "#9c4635";

function leftSleeve() {
  const shape =
    "M-45 3C-42 -38 -11 -52 15 -39Q40 -31 45 4L43 44L51 105L45 146L-48 141L-45 91L-52 60Z";
  return group(
    "translate(816 548) rotate(37.06) scale(1 0.64)",
    gradient("inner-elbow", [
      [0, "#a34532"],
      [0.58, "#d46a3f"],
      [1, "#e88848", 0],
    ]) +
      path(
        "M-35 132L35 135L33 191Q28 216 4 216Q-24 218 -31 198Z",
        paint("inner-elbow")
      ) +
      line("M-33 146L-33 181M34 135L33 172", ink, 3.4) +
      path(shape, paint("far"), ink, 4.7) +
      clip(
        "sleeve-left",
        path(shape, ink),
        rect(-62, -52, 128, 227, paint("warmcloth")) +
          fade(
            0.51,
            path(
              "M-59 -4L-29 12L-18 71L-30 54L-10 87L-22 86L1 117L-38 106L-46 141L-71 149ZM43 20L23 68L38 53L8 93L39 84L18 120L53 125Z",
              deep
            )
          ) +
          line(
            "M-34 51Q-25 76 -6 81M30 66L19 79M-22 99Q-2 111 19 96",
            deep,
            2.4
          ) +
          stitching("M-39 9Q-14 -32 27 -16")
      ) +
      line("M-24 -35Q7 -58 36 -20L42 -2", "#ffd276", 4)
  );
}

export function farForearm() {
  // At the desk this forearm points away from the camera. Draw the joint
  // in its own coordinates so the same elbow also fits the longer projection.
  const contour =
    "M-32 -19Q-20 -39 7 -39Q31 -37 36 -20L35 25Q32 61 24 105L18 163L-18 169L-24 128L-34 61Q-39 24 -32 -19Z";
  return (
    gradient("lower-arm", ["#be583d", "#e98749", "#ffc26e"], 0.94, 0.24) +
    group(
      "translate(742 646) rotate(26.805) scale(1 0.642)",
      path(contour, paint("lower-arm")) +
        line(
          "M-30 -19Q-20 -39 7 -39Q31 -37 36 -20L35 25Q32 61 24 105L18 163M-18 169L-24 128L-34 61Q-39 24 -32 -19",
          ink,
          3.8
        ) +
        clip(
          "elbow-shadow",
          path(contour, ink),
          path(
            "M-40 7L-29 26L-25 57L-19 53L-21 99L-13 142L-11 184H-44Z",
            "#b8543a"
          ) +
            path("M-44 -55H64V12L33 9L3 -4L-34 11Z", "#bb5138") +
            path("M29 40L30 64L20 105L19 121L11 156L22 160L43 48Z", "#ffba62") +
            line("M-17 63L-14 74M17 96L14 105M-8 66L-7 70", crease, 1.65)
        )
    )
  );
}

function farCuff() {
  const contour =
    "M-47 117L-49 111Q-40 94 18 105L42 114L47 124L54 134L51 162L15 156L-39 166Q-55 167 -54 153L-57 135Z";
  return group(
    "translate(816 548) rotate(37.06) scale(1 0.64)",
    path(contour, paint("rolled"), ink, 5.1) +
      clip(
        "far-turn",
        path(contour, ink),
        path(
          "M-57 117Q-10 97 52 128L57 146Q4 129 -58 150Z",
          paint("sleeve"),
          ink,
          3.8
        ) +
          fade(
            0.57,
            path(
              "M-61 111L-17 116L-46 128L-26 133L16 153L52 140L63 191H-61Z",
              deep
            )
          ) +
          stitching("M-48 124Q-8 113 45 134", "#ffd588", 2.3)
      ) +
      line("M7 105Q49 107 49 128", "#ffda83", 4)
  );
}

function fingers() {
  // Leave the wrist open where the hand joins the forearm.
  const contour =
    "M680 697Q655 690 633 694L614 698Q606 699 599 706L580 726Q575 733 580 736Q584 740 590 736L602 726L594 739Q590 746 596 749Q602 752 608 745L620 730L614 743Q610 751 617 754Q623 757 629 750L643 735L637 744Q633 751 640 754Q646 757 653 751L664 742L674 740L661 747Q655 754 665 757Q683 760 703 751Q719 744 731 725";
  const shape = `${contour}Q725 704 709 699L692 695Z`;
  return (
    gradient("dorsal", ["#ffa652", "#e58b48", "#c2613c"], 0.26, 0.94) +
    path(shape, paint("dorsal")) +
    clip(
      "fingers",
      path(shape, ink),
      path(
        "M571 727L602 699L655 687L704 697L684 704L658 699L633 702L615 705Z",
        "#ffc064"
      ) +
        path(
          "M584 743L607 715L625 709L603 739L628 716L647 713L624 742L651 722L678 717L654 742L680 732L704 720L720 731L706 745L660 771L574 754Z",
          "#b45438"
        ) +
        path(
          "M593 743L612 718L636 708L621 723L615 723L605 739ZM616 747L637 719L658 715L641 723L632 735ZM638 747L657 727L677 724L667 732L658 735L641 751Z",
          "#ed8b48"
        ) +
        path(
          "M658 757L673 742Q701 737 704 725L714 731L731 719Q721 746 703 751L673 759Z",
          "#d97844"
        ) +
        line(
          "M605 704L622 700L642 698M603 724L614 714L631 710M628 729L637 721L650 718M645 740L657 729L667 727",
          "#ffbf62",
          2.4
        )
    ) +
    line(contour, ink, 3.8) +
    line(
      "M602 726L612 713L630 709M620 730L634 718L653 714M643 735L655 725L675 722M674 740Q690 738 695 731",
      deep,
      3.05
    ) +
    line(
      "M656 707L663 709M677 713L682 716M691 704L697 701M713 731L716 724M679 749L683 752",
      crease,
      1.8
    )
  );
}

function rightSleeve() {
  const cap =
    "M1020 539Q1046 504 1077 526Q1104 543 1114 601L1127 653L1124 664L1138 686L1073 732L1050 705L1038 660L1022 624L1014 580Z";
  return (
    path(cap, paint("sleeve"), ink, 4.8) +
    clip(
      "sleeve-right",
      path(cap, ink),
      rect(1002, 513, 155, 220, paint("warmcloth")) +
        fade(
          0.53,
          path(
            "M1016 532L1045 544L1074 590L1052 582L1061 617L1080 621L1058 628L1070 657L1106 642L1065 683L1120 686L1101 770L1015 693L990 587Z",
            deep
          )
        ) +
        path(
          "M1058 526Q1091 534 1103 586L1119 641L1109 625L1112 647L1097 621L1092 587L1088 599L1073 555L1053 540Z",
          paint("fabriclight")
        ) +
        line(
          "M1027 585Q1035 625 1051 629M1031 625L1055 645L1086 623M1059 665Q1072 645 1090 644M1104 635L1114 650",
          deep,
          2.6
        ) +
        stitching("M1028 538Q1063 542 1077 585")
    ) +
    line("M1042 523Q1097 504 1112 602L1121 640", "#ffd47b", 4.8) +
    line("M1083 536Q1106 550 1114 601M1127 658L1131 671", "#ffec9f", 3.1)
  );
}

function nearCuff() {
  const shape =
    "M1043 685Q1068 664 1121 657Q1141 654 1142 673L1138 684L1149 694L1142 712Q1095 713 1060 746L1049 739L1047 723L1036 715L1038 700L1031 693Z";
  return (
    path(shape, paint("rolled"), ink, 4.6) +
    clip(
      "turnback",
      path(shape, ink),
      path(
        "M1030 694Q1078 659 1134 669L1144 685Q1089 688 1038 720Z",
        paint("sleeve"),
        ink,
        3
      ) +
        fade(
          0.53,
          path(
            "M1029 688L1058 696L1079 687L1062 708L1093 697L1076 718L1145 695L1161 723L1074 751L1035 738Z",
            deep
          )
        ) +
        stitching("M1045 699Q1072 675 1137 678") +
        line("M1050 718Q1085 696 1140 692M1047 712L1040 707", ink, 2.5) +
        path("M1114 651L1148 640L1165 718L1129 714Z", paint("fabriclight"))
    ) +
    line("M1105 663Q1146 648 1140 678L1138 683L1147 693", "#ffd677", 4)
  );
}

// The elbow is a rounded joint shared by the cuff and the lower arm.
// The sleeve hides the upper rim while the wrist swings freely below.
function elbow() {
  return (
    gradient("elbow", [
      [0, "#a94937"],
      [0.4, "#e68645"],
      [0.82, "#ee9250", 0.9],
      [1, "#e89555", 0],
    ]) +
    path(
      "M1053 698L1137 688L1133 743Q1131 779 1116 789Q1090 799 1067 784Q1057 771 1056 749Z",
      paint("elbow")
    ) +
    path(
      "M1055 699L1137 687L1134 717Q1116 716 1100 736L1082 735L1056 751Z",
      "#a94b39"
    ) +
    line("M1053 708Q1051 727 1058 742M1136 703L1131 757", ink, 3.8) +
    line("M1133 713L1129 749", "#ffde7a", 3.3)
  );
}

export function forearm() {
  return (
    gradient(
      "skin-arm",
      ["#ffbd68", "#f3994c", "#dd7143", "#b54c36"],
      0.23,
      1
    ) +
    path(
      "M908 764Q992 753 1065 740Q1128 723 1133 759Q1139 799 1095 807Q1051 815 985 811L916 809L903 800Z",
      paint("skin-arm")
    ) +
    line(
      "M912 764Q992 753 1064 740M1132 752Q1144 797 1095 807Q1051 815 985 811L916 809",
      ink,
      4.2
    ) +
    path(
      "M922 766Q992 754 1058 744L1084 741L1106 747L1066 754L1020 758L959 771L947 777Z",
      "#ffcc72"
    ) +
    path(
      "M933 802Q1033 811 1081 798Q1126 787 1131 758Q1135 793 1099 803L1050 810L950 808Z",
      "#c35b3e"
    ) +
    line("M1130 754Q1138 786 1108 799M968 759L1054 745", "#ffe387", 3.7) +
    line(
      "M1040 760L1033 765M1106 786L1112 778M962 782L972 777M1023 789L1034 786",
      "#cc633b",
      1.4
    )
  );
}

function palm() {
  const d =
    "M925 754Q893 734 867 732L812 728Q795 730 786 737L758 754L733 775Q725 785 733 791Q738 794 745 790L754 787L746 796Q741 806 751 809Q756 812 771 803L764 812Q758 822 768 826Q777 829 789 818L808 806L834 807Q819 820 834 828Q840 832 854 822L874 818Q901 824 921 815L949 811Z";
  return (
    path(d, "#f09953", ink, 4.2) +
    path(
      "M917 757Q902 739 867 734L815 730L795 736L841 738L859 745L876 743L911 760L951 775L953 759Z",
      "#ffbd62"
    ) +
    path(
      "M750 784L770 763L794 760L771 776L756 788L753 796L782 777L814 773L797 790L766 815L781 819L823 797L852 798L839 808L835 824L856 814L878 812L904 815L926 813L966 814L940 781L874 781L822 754Z",
      "#d97642"
    ) +
    gradient(
      "skin-join",
      [
        [0, "#ed904e"],
        [0.37, "#ed904e"],
        [1, "#e88847", 0],
      ],
      1,
      0
    ) +
    path(
      "M919 757L966 752L1032 770L1012 811L975 818L915 814L900 800Z",
      paint("skin-join")
    ) +
    line(
      "M739 792L768 766L791 751L820 754M767 806L792 783L817 773L835 779M791 816L811 803L845 796L861 799M855 797L832 811Q822 820 836 827Q842 831 857 821L876 818Q898 824 922 815",
      deep,
      3.5
    ) +
    line(
      "M795 753L803 757M806 784L810 789M813 807L817 810M851 742L863 748M879 755L885 764M890 774L894 784M920 797L929 791",
      crease,
      2.2
    ) +
    line(
      "M739 771L780 744L809 731L833 732M763 774L791 756L806 757M784 793L801 780L818 777M816 804L835 800",
      "#ffc369",
      3
    ) +
    path("M851 775L865 763L875 802L859 792Z", "#e58345")
  );
}

export const farSleeve = () => cloth() + leftSleeve() + farCuff();
export const nearSleeve = () => cloth() + elbow() + rightSleeve() + nearCuff();

export const farHand = () => move(125, 148, fingers(), 0, 0.81);
export const nearHand = () => move(181, 160, palm(), 0, 0.8);

// A hand leaving the keyboard rotates onto its little-finger edge.
// The thumb is set back at the heel of the palm. Each fingertip curls
// at a slightly different height, with the index finger hanging longest.
export function relaxedHand(near: boolean) {
  const outline =
    "M-19 -4Q-16 0 -21 19C-28 33 -26 54 -25 65L-21 77Q-17 84 -13 80L-10 87Q-5 94 0 89Q6 98 11 91L14 76Q21 60 19 43L24 53Q30 59 33 51Q32 37 25 25L19 12L17 -4";
  const shape = `${outline}Q7 -19 -19 -4Z`;
  const x = near ? 922 : 694;
  const y = near ? 790 : 741;
  return (
    gradient(
      "palm",
      near
        ? ["#b44b39", "#e88649", "#ffae5e"]
        : ["#be5c41", "#e88648", "#fbac5a"],
      1,
      0.21
    ) +
    move(
      x,
      y,
      group(
        near ? "scale(-1 1)" : "scale(1 1)",
        path(shape, paint("palm")) +
          gradient("join", [
            [0, "#ed9551", 0],
            [0.57, "#ed9551", 0.9],
            [1, "#ed9551", 0],
          ]) +
          path("M-16 -23H18L16 10L-17 13Z", paint("join")) +
          clip(
            "curl",
            path(shape, ink),
            path(
              "M-29 11L-12 30L-10 47L-16 60L-12 75L-6 69L1 83L7 67L14 60L8 37L24 27L35 59L26 102H-32Z",
              "#c65b3b"
            ) +
              path(
                "M-16 -2L-10 17L-13 34L-18 25L-20 50L-25 43V0ZM4 29L15 21L23 31L28 50L20 39L12 41L10 34Z",
                "#ffbd68"
              ) +
              line(
                "M-16 17L-10 22M-5 17L-1 20M-6 44L-2 48M9 49L12 47M23 39L25 39",
                crease,
                1.9
              )
          ) +
          line(outline, ink, 3.8) +
          line(
            "M-13 80L-16 62L-14 55M0 89L-4 69L-2 56M11 92L8 72L10 59M19 43L13 34L7 32",
            deep,
            2.7
          ) +
          line("M-21 26Q-26 52 -21 65M-6 84L-7 76M19 27L25 35", "#ffc978", 2.5)
      )
    )
  );
}
