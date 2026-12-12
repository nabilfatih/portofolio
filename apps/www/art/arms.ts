import type { Joint } from "#www/src/world/joints";
import { far, near, segment } from "#www/src/world/joints";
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

// Draw each limb along its long axis. The first frame, motion solver and
// social card all use the same three attachment points.
function along(a: Joint, b: Joint, length: number, drawing: string) {
  const bone = segment(a, b);
  return group(
    `translate(${a.x} ${a.y}) rotate(${bone.angle}) scale(1 ${bone.length / length})`,
    drawing
  );
}

function cuff(side: boolean) {
  const hem =
    "M-43 110Q-23 96 10 101L40 108Q47 109 45 122L49 133L45 151Q12 145 -36 157Q-46 159 -46 150L-49 140L-45 133L-48 123Z";
  return group(
    side ? "rotate(-5 0 128)" : "rotate(3 0 128)",
    path(hem, paint("rolled"), ink, 4.2) +
      clip(
        "turnback",
        path(hem, ink),
        path(
          "M-49 114Q-5 100 48 118L50 138Q0 126 -50 146Z",
          paint("sleeve"),
          ink,
          3.4
        ) +
          fade(
            0.52,
            path(
              "M-53 93L-16 101L-36 116L-14 112L-32 126L6 135L12 155L-6 146L-53 165Z",
              deep
            )
          ) +
          path("M21 98L64 98V164H26L40 136Z", paint("fabriclight")) +
          stitching("M-39 121Q-8 113 37 124", "#ffda8b", 2) +
          line("M-34 140L-7 135M-35 111L-17 108", deep, 1.8)
      ) +
      line("M6 101Q48 102 44 118L48 132", "#ffde8e", 3.5)
  );
}

function sleeve(front: boolean) {
  const bone = front ? near : far;
  const cap = front
    ? "M-37 -2C-29 -44 16 -45 31 -15Q43 4 41 35L44 76L39 87L45 112L40 134L-39 143L-38 117L-44 105L-40 66L-45 33Z"
    : "M-38 -3C-31 -39 7 -48 31 -20Q43 -6 39 25L44 55L40 69L42 100L39 132L-41 137L-45 106L-41 91L-47 60L-41 21Z";
  // A solid core extends from under the roll into the lower arm's round
  // socket. Fade only the pigment at the seam, never the outer silhouette.
  const inside = front ? "M-31 147L-31 162" : "M31 143L32 158L32 187";
  const outside = front ? "M31 142Q34 164 32 192" : "M-31 147Q-34 167 -32 192";
  return (
    cloth() +
    along(
      bone.shoulder,
      bone.elbow,
      192,
      gradient("inner-elbow", [
        [0, "#ad4732"],
        [0.41, "#de7140"],
        [0.8, "#ee8d48"],
        [1, "#ed8d49"],
      ]) +
        path(
          "M-32 126H31Q34 158 32 192C32 210 18 222 0 222C-18 222 -32 210 -32 192Q-33 155 -32 126Z",
          paint("inner-elbow")
        ) +
        path(
          "M-32 129L33 132L32 149L6 155L-4 165L-17 162L-32 171Z",
          "#bc5536"
        ) +
        line(inside, ink, 3.5) +
        line(outside, ink, 3.8) +
        line(front ? "M28 148L29 181" : "M27 150L28 170", "#ffc467", 3.3) +
        path(cap, paint(front ? "sleeve" : "far"), ink, 4.5) +
        clip(
          "shell",
          path(cap, ink),
          rect(-55, -49, 114, 198, paint("warmcloth")) +
            fade(
              0.51,
              path(
                front
                  ? "M-50 -40L-23 -23L-16 28L-6 51L-28 37L-17 76L3 84L-15 89L-10 110L20 89L-2 118L14 150L-58 154Z"
                  : "M-49 -9L-36 -14L-19 39L-28 29L-15 77L-2 89L-17 83L-11 110L16 116L-40 146L-62 126ZM42 0L24 42L34 38L17 78L23 73L8 107L39 90L58 42Z",
                deep
              )
            ) +
            path(
              "M-10 -38Q38 -23 30 17L39 52L34 49L41 95L56 79L54 -47Z",
              paint("fabriclight")
            ) +
            line(
              front
                ? "M-38 22L-19 48M-32 52L-17 76L-5 79M-26 99L-8 91L15 79M14 96L37 91"
                : "M-38 43Q-29 68 -8 75M34 57L20 72M-27 90Q-5 102 22 86",
              deep,
              2.4
            ) +
            stitching("M-36 6Q-10 -34 26 -6")
        ) +
        line(
          front
            ? "M-17 -29C8 -41 34 -24 38 3L40 17"
            : "M-29 -20Q2 -50 31 -19L36 -7",
          "#ffda83",
          3.9
        ) +
        line("M29 -11L36 8M40 43L41 62", "#ffec9f", 2.5) +
        cuff(front)
    )
  );
}

function lowerArm(front: boolean) {
  const bone = front ? near : far;
  // Both axes end at the same wrist. The proximal arc supplies the outside
  // contour as the elbow opens from a right angle to an almost straight arm.
  const contour =
    "M-19 167C-19 133 -30 83 -33 57Q-36 24 -32 0C-32 -19 -18 -32 0 -32C18 -32 32 -19 32 0Q35 24 31 51C28 87 18 130 19 167";
  return (
    gradient(
      "skin-arm",
      front
        ? ["#c8503a", "#e98947", "#ffbf67"]
        : ["#b7513a", "#e98947", "#ffbe68"],
      1,
      0.18
    ) +
    along(
      bone.elbow,
      bone.wrist,
      166,
      path(`${contour}L14 181H-17Z`, paint("skin-arm")) +
        clip(
          "skin-edge",
          path(`${contour}L14 181H-17Z`, ink),
          path(
            "M-33 -5Q-32 25 -15 64L-20 61L-8 116L-15 106L-11 164L-32 178L-54 70Z",
            "#c85d3e"
          ) +
            path(
              "M-31 0C-34 -43 34 -42 32 0Q26 26 10 45L9 38L-10 36Z",
              "#ed8d49"
            ) +
            path(
              "M27 6Q33 40 25 78L12 125L19 104L11 156L31 166L47 15Z",
              "#ffcb75"
            ) +
            line("M-18 49L-11 59M16 88L12 99M-11 124L-3 131", crease, 1.5)
        ) +
        line(contour, ink, 3.8) +
        line(
          front
            ? "M-20 -20Q-5 -34 15 -23M28 24Q30 49 22 84"
            : "M27 31Q26 62 19 92",
          "#ffde85",
          2.7
        )
    )
  );
}

function fingers() {
  // Leave the wrist open where the hand joins the forearm.
  const contour =
    "M696 689Q693 698 680 697Q655 690 633 694L614 698Q606 699 599 706L580 726Q575 733 580 736Q584 740 590 736L602 726L594 739Q590 746 596 749Q602 752 608 745L620 730L614 743Q610 751 617 754Q623 757 629 750L643 735L637 744Q633 751 640 754Q646 757 653 751L664 742L674 740L661 747Q655 754 665 757Q683 760 703 751Q719 744 731 725";
  const shape = `${contour}Q727 705 709 697L696 689Z`;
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

function palm() {
  const d =
    "M932 763Q925 765 916 759Q893 737 867 732L812 728Q795 730 786 737L758 754L733 775Q725 785 733 791Q738 794 745 790L754 787L746 796Q741 806 751 809Q756 812 771 803L764 812Q758 822 768 826Q777 829 789 818L808 806L834 807Q819 820 834 828Q840 832 854 822L874 818Q893 824 915 815Q926 812 936 810";
  return (
    path(`${d}Q950 784 932 763Z`, "#ee934d") +
    path(
      "M916 761Q896 739 867 734L815 730L795 736L841 738L859 745L876 743L909 762L927 766Z",
      "#ffbd62"
    ) +
    path(
      "M750 784L770 763L794 760L771 776L756 788L753 796L782 777L814 773L797 790L766 815L781 819L823 797L852 798L839 808L835 824L856 814L878 812L900 815L913 812L935 808L931 785L874 781L822 754Z",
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
      "M906 761L932 765L953 765L956 805L914 812L900 800Z",
      paint("skin-join")
    ) +
    line(d, ink, 4.6) +
    line(
      "M739 792L768 766L791 751L820 754M767 806L792 783L817 773L835 779M791 816L811 803L845 796L861 799M855 797L832 811Q822 820 836 827Q842 831 857 821L876 818Q898 824 915 815",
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

export const farSleeve = () => sleeve(false);
export const nearSleeve = () => sleeve(true);
export const farForearm = () => lowerArm(false);
export const forearm = () => lowerArm(true);

export const farHand = () => move(125, 148, fingers(), 0, 0.81);
export const nearHand = () => move(181, 160, palm(), 0, 0.8);

// A hand leaving the keyboard rotates onto its little-finger edge.
// The thumb is set back at the heel of the palm. Each fingertip curls
// at a slightly different height, with the index finger hanging longest.
export function relaxedHand(front: boolean) {
  const outline =
    "M-19 -7Q-16 0 -21 19C-28 33 -26 54 -25 65L-21 77Q-17 84 -13 80L-10 87Q-5 94 0 89Q6 98 11 91L14 76Q21 60 19 43L24 53Q30 59 33 51Q32 37 25 25L19 12L19 -7";
  const shape = `${outline}Q7 -19 -19 -7Z`;
  const { x, y } = (front ? near : far).wrist;
  return (
    gradient(
      "palm",
      front
        ? ["#b44b39", "#e88649", "#ffae5e"]
        : ["#be5c41", "#e88648", "#fbac5a"],
      1,
      0.21
    ) +
    move(
      x,
      y,
      group(
        front ? "scale(-1 1)" : "scale(1 1)",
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
