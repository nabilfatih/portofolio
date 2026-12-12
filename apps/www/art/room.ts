import {
  clip,
  dot,
  fade,
  glow,
  gradient,
  group,
  ink,
  line,
  move,
  n,
  oval,
  paint,
  path,
  random,
  rect,
  repeat,
  sepia,
} from "./ink.ts";
import { flecks, plank, timber, weave } from "./material.ts";

const aperture = "M1051 654V155Q1051 63 1148 63H1830Q1924 63 1924 155V654Z";
const arch = "M1002 680V142Q1002 25 1122 25H1854Q1971 25 1971 142V680Z";

function plaster() {
  const pick = random(93_145);
  return (
    gradient("wall", ["#543041", "#8d4943", "#d6834e", "#ffb962"], 0.97, 0.2) +
    gradient("shade", [
      [0, "#26172a", 0.79],
      [0.42, "#321929", 0.2],
      [0.74, "#380f23", 0.17],
      [1, "#301427", 0.72],
    ]) +
    glow("pool", "#ff9d47", 0.63) +
    flecks("lime", 1917, "#682c29", "#ffda8b", 700) +
    rect(-250, -134, 2440, 1032, paint("wall")) +
    oval(1150, 381, 773, 491, paint("pool")) +
    fade(
      0.66,
      path("M1184 74L1114 602L398 864L-258 864L-258 645Z", "#ffc768")
    ) +
    path("M1043 196L1043 578L460 822L-40 822Z", "#fbb260") +
    fade(0.71, path("M1044 209L1044 316L20 866H-279Z", "#d68649")) +
    fade(0.27, path("M1101 103L1044 187L174 618L246 565Z", "#ffe39a")) +
    rect(-260, -120, 2450, 970, paint("shade")) +
    fade(0.52, rect(-260, -120, 2460, 970, paint("lime"))) +
    fade(
      0.26,
      repeat(118, (i) => {
        const x = n(pick(-232, 2120));
        const y = n(pick(0, 790));
        const len = n(pick(3, 34));
        return path(
          `M${x} ${y}l-${len} 3l${len * 0.75} -3l3 -4Z`,
          i % 3 ? "#ffd698" : "#613746"
        );
      })
    ) +
    line(
      "M956 96L946 119L949 132L929 139M942 134L931 152M348 663L394 647L423 650L454 617",
      "#80392e",
      2.5
    )
  );
}

function roomWall() {
  const outer = rect(-250, -130, 2450, 1030, "white");
  const shade = path(aperture, "black");
  return (
    `<defs><mask id="open">${outer + shade}</mask></defs><g mask="url(#open)">` +
    plaster() +
    rect(-260, 554, 2500, 292, paint("walnut")) +
    repeat(26, (i) =>
      rect(-247 + i * 96, 570, 95, 269, paint("upright"), 0, ink, 3)
    ) +
    fade(0.48, rect(-264, 571, 2515, 274, "#25172b")) +
    fade(0.7, path("M995 575L793 835L460 843L903 569Z", "#e28a40")) +
    plank(-248, 551, 2430, 26) +
    plank(-250, 785, 2520, 49, "walnut") +
    line("M-247 577H2177M-254 832H2173", "#341923", 7) +
    path("M-248 581H1022L990 608H-262Z", "#432128") +
    rect(1939, -70, 240, 901, paint("upright"), 2, ink, 6) +
    fade(0.46, rect(1963, 0, 222, 849, ink)) +
    repeat(5, (i) => line(`M${1981 + i * 48} -120v956`, ink, 3)) +
    path("M311 -47H2284V-125H-270L-263 125L94 111Z", "#2b202c") +
    repeat(11, (i) =>
      line(`M${-280 + i * 258} -122L${i * 217 - 104} 2`, "#6b392e", 5)
    ) +
    plank(-259, -21, 2447, 70, "darkwood") +
    plank(-252, 46, 2428, 17, "walnut") +
    fade(0.53, path("M-248 65H1653L1058 93L276 99L-248 175Z", "#271830")) +
    path(
      "M-291 -170L110 -70L426 -19L331 63L-245 202Z",
      paint("walnut"),
      ink,
      6
    ) +
    path("M-268 139L274 -31L385 -20L-249 216Z", paint("darkwood"), ink, 4) +
    path("M-270 209L387 -25L438 11L-268 238Z", "#231623") +
    fade(0.5, path("M910 60H1010L879 156L910 112Z", "#40233a")) +
    fade(0.52, move(-29, 21, path(arch, ink))) +
    path(arch, paint("upright"), ink, 7) +
    path(
      "M1021 654V149Q1021 41 1136 41H1844Q1957 41 1957 148V654Z",
      paint("goldwood"),
      sepia,
      4
    ) +
    path(
      "M1030 637V151Q1030 53 1142 53H1836Q1941 53 1941 151V637Z",
      "#63302a",
      ink,
      3
    ) +
    line(
      "M1036 617V153Q1036 54 1140 55L1842 55Q1937 58 1937 151L1937 610",
      "#ffc467",
      4
    ) +
    line(aperture, ink, 11) +
    line("M1046 617V152Q1048 72 1124 63", "#ffe191", 6) +
    line("M1929 602L1929 171Q1928 111 1895 87", "#dd8343", 4) +
    "</g>"
  );
}

function windowsill() {
  return (
    path("M1033 615H1962L2011 639H971Z", paint("goldwood"), ink, 5) +
    path("M1059 615H1939L1976 627H994Z", "#ffda87") +
    line("M1080 618H1901M1270 627H1375M1432 625H1618", "#ffed9c", 3.5) +
    rect(972, 637, 1033, 28, paint("oak"), 3, ink, 4) +
    line("M977 639H2001", "#ffcf69", 4) +
    line("M975 661H2004", "#5a302d", 4) +
    fade(0.8, path("M992 665H1925L1845 732H958Z", "#40212a")) +
    repeat(3, (i) =>
      move(
        1052 + i * 418,
        645,
        path("M0 9L29 13L9 54L-4 60Z", paint("walnut"), ink, 3) +
          dot(11, 21, 3, "#fdb462", ink, 1.5)
      )
    )
  );
}

function floorboards() {
  const pick = random(8817);
  return (
    gradient(
      "bounce",
      [
        [0, "#e9ad63", 0.16],
        [0.72, "#c66137", 0.3],
        [1, "#39243a", 0.75],
      ],
      0.25,
      0.95
    ) +
    rect(-248, 822, 2419, 388, paint("walnut")) +
    repeat(16, (i) => {
      const x = -290 + i * 177;
      const far = 889 + (x - 889) * 2.1;
      const d = `M${x} 826H${x + 177}L${far + 371.7} 1214H${far}Z`;
      return (
        path(d, paint(i % 3 ? "oak" : "walnut"), ink, 3.8) +
        fade(n(pick(0.23, 0.59)), path(d, paint("upright"))) +
        line(`M${x + 6} 830L${far + 9} 1209`, "#f5a050", 3)
      );
    }) +
    repeat(6, (i) => line(`M-250 ${835 + 38 * i + i * i * 7}h2440`, ink, 4)) +
    rect(-256, 824, 2434, 398, paint("bounce")) +
    fade(0.55, path("M1807 828L1280 828L186 1201H1079Z", "#ffb746")) +
    path("M1881 831L1472 1113L1215 1192L1730 927Z", "#95462e") +
    line("M-242 824H2164", ink, 7)
  );
}

function kilim() {
  return (
    weave("kilim", "#933530", "#ffca62", 6) +
    group(
      "matrix(1 0 -0.55 0.53 621 925)",
      repeat(91, (i) =>
        line(
          `M${i * 14} 464l0 31M${i * 14} 0v-24`,
          i % 2 ? "#edb260" : "#f5cb91",
          6
        )
      ) +
        rect(0, 0, 1270, 470, paint("kilim"), 4, ink, 6) +
        rect(16, 12, 1238, 446, "none", 0, "#df8950", 9) +
        rect(38, 32, 1194, 404, "none", 0, "#542333", 17) +
        rect(61, 56, 1148, 355, "none", 0, "#ffc778", 4) +
        repeat(31, (i) =>
          move(
            40 + i * 39,
            33,
            path("M0 -12L12 0L0 12L-12 0Z", "#e0a461") + dot(0, 0, 5, "#ac4932")
          )
        ) +
        repeat(7, (i) =>
          move(
            1137,
            77 + i * 48,
            path("M0 -24L28 0L0 24L-28 0Z", "#d8793d") + dot(0, 0, 9, "#542333")
          )
        ) +
        repeat(9, (i) =>
          move(
            115 + i * 118,
            238,
            path("M0 -143L85 0L0 143L-85 0Z", "#643448", "#ffc575", 4) +
              path(
                "M0 -100L37 -47L23 -14L55 7L0 93L-55 7L-23 -14L-37 -47Z",
                "#ae513e",
                "#ef9a56",
                7
              ) +
              path("M0 -47L31 1L0 49L-31 1Z", "#fdc87e") +
              dot(0, 0, 10, ink)
          )
        )
    )
  );
}

export function room() {
  return timber() + roomWall() + floorboards() + kilim() + windowsill();
}

export function curtain() {
  const silhouette =
    "M1830 2L2057 -9Q1996 148 2012 326Q2032 532 2085 653Q2027 629 2000 677Q1931 637 1872 681Q1835 689 1811 651Q1784 652 1741 635Q1782 578 1811 507Q1874 324 1830 2Z";
  return (
    gradient(
      "linen",
      ["#fff6bd", "#ffdc94", "#fffae1", "#ebb27f", "#a45851"],
      1,
      0.32
    ) +
    fade(0.94, path(silhouette, paint("linen"), "#543131", 4.4)) +
    clip(
      "folds",
      path(silhouette, ink),
      fade(
        0.57,
        path(
          "M1861 4Q1902 475 1755 631L1823 653Q1900 499 1885 19M1914 4Q1924 478 1841 668L1872 681Q1955 640 1926 312L1936 -4Z",
          "#d27952"
        )
      ) +
        fade(
          0.83,
          path(
            "M1889 59Q1946 429 1859 660Q1918 639 1898 663Q1952 486 1889 59M1962 -22Q1956 323 1989 617L2024 664L2021 332Z",
            "#ffedba"
          )
        ) +
        fade(
          0.5,
          repeat(20, (i) =>
            line(
              `M${1849 + i * 8} 5Q${1892 + i * 4} 414 ${1771 + i * 13} 686`,
              "#ffebb6",
              1.3
            )
          )
        ) +
        line(
          "M1824 754Q1952 377 1890 53M1882 660Q1951 480 1921 230M1973 246Q1965 453 2013 657M1787 624Q1877 470 1862 177",
          "#a76048",
          2.5
        ) +
        line("M1824 55Q1868 411 1744 637", "#fffcdb", 9) +
        line(
          "M1748 614Q1786 631 1822 627Q1838 662 1881 656Q1949 617 2009 659",
          "#f2aa6c",
          3.7
        )
    )
  );
}
