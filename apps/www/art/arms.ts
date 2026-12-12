import { cloth, stitching } from "./clothes.ts";
import {
  clip,
  fade,
  gradient,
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
    "M825 517Q801 513 778 541L742 587L716 635L787 687Q808 659 821 618L840 569L841 530Z";
  return (
    path(shape, paint("far"), ink, 4.5) +
    clip(
      "sleeve-left",
      path(shape, ink),
      rect(694, 496, 158, 204, paint("warmcloth")) +
        fade(
          0.55,
          path(
            "M844 533L807 567L820 542L784 580L792 580L762 602L788 594L754 622L803 649L787 679L853 673Z",
            deep
          )
        ) +
        line(
          "M772 572L788 567M757 597Q781 599 799 582M780 624L811 591M828 553L824 583",
          deep,
          2.4
        ) +
        stitching("M827 534Q795 564 775 588")
    ) +
    line("M799 525Q820 515 836 545", "#ffc268", 3)
  );
}

export function farForearm() {
  const outline =
    "M731 628Q775 634 792 659Q798 677 771 705L711 747Q697 751 677 743Q672 735 680 713L707 673Q715 654 731 628Z";
  return (
    gradient("lower-arm", ["#be583d", "#e98749", "#ffc26e"], 0.94, 0.24) +
    path(outline, paint("lower-arm"), ink, 3.8) +
    clip(
      "elbow-shadow",
      path(outline, ink),
      path("M725 640L706 687L692 714L687 739L706 747L664 746Z", "#b8543a") +
        path(
          "M698 628L795 668L781 692L765 681L742 680L727 663L704 673Z",
          "#a44936"
        ) +
        path("M788 675L774 699L716 743L715 734L741 713L747 700Z", "#ffac55") +
        line("M716 689L724 684M755 693L748 699M704 709L710 703", crease, 1.65)
    )
  );
}

function farCuff() {
  const cuff =
    "M733 604Q755 604 792 632L807 650Q812 665 798 672Q799 682 788 687L761 670L734 657L703 651L703 638L710 627L711 614Z";
  return (
    path(cuff, paint("rolled"), ink, 4.5) +
    clip(
      "far-turn",
      path(cuff, ink),
      path(
        "M716 615Q746 613 784 643L797 669L791 677L759 649L702 637Q700 624 716 615Z",
        paint("sleeve"),
        ink,
        3.1
      ) +
        fade(
          0.55,
          path(
            "M707 637L737 636L754 646L767 645L791 666L804 667L795 694L761 672L704 653Z",
            deep
          )
        ) +
        stitching("M709 633Q738 632 754 645L779 662")
    ) +
    line("M725 607Q742 600 782 627", "#ffc466", 3)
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
