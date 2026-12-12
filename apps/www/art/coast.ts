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
  ovalLoop,
  paint,
  path,
  radial,
  random,
  rect,
  repeat,
  star,
} from "./ink.ts";

export function evening() {
  return (
    gradient("air", [
      [0, "#355d91"],
      [0.26, "#749ec1"],
      [0.41, "#e29c99"],
      [0.58, "#ffb363"],
      [0.68, "#ffe8a0"],
      [1, "#fa9561"],
    ]) +
    rect(920, -120, 1220, 900, paint("air")) +
    glow("dusk", "#ffcb64", 0.9) +
    oval(1480, 411, 496, 242, paint("dusk")) +
    fade(
      0.35,
      path(
        "M955 237Q1180 277 1514 300L1092 279ZM1808 208L1355 314L2000 192ZM1872 250L1456 330L1932 268Z",
        "#ffe4a8"
      )
    ) +
    gradient("base", ["#ffd890", "#ffac74", "#b07070"]) +
    rect(920, 420, 1200, 420, paint("base"))
  );
}

export function sun() {
  return (
    glow("haze", "#ff9d30", 0.75) +
    glow("heat", "#fff99e", 0.96) +
    dot(1482, 378, 178, paint("haze")) +
    dot(1482, 378, 102, paint("heat")) +
    radial("disc", ["#fffed4", "#fff8b7", "#fffede"]) +
    dot(1482, 378, 50, paint("disc")) +
    dot(1482, 378, 49, "none", "#fffbea", 2)
  );
}

function cloud(seed: number, x: number, y: number, size: number, flip = false) {
  const pick = random(seed);
  const lobes = [
    [0, -13, 30],
    [40, -36, 45],
    [72, -43, 41],
    [84, -77, 41],
    [138, -80, 65],
    [122, -116, 37],
    [174, -84, 36],
    [207, -48, 47],
    [254, -37, 29],
    [280, -17, 26],
    [302, -15, 17],
    [325, -7, 11],
  ] as const;
  const bank =
    lobes
      .map(([cx, cy, r]) => {
        const radius = r * pick(0.65, 1.19);
        return (
          ovalLoop(cx, cy, radius) +
          repeat(6, (i) => {
            const a = (i * Math.PI) / 5;
            return ovalLoop(
              cx + Math.cos(a) * radius * 0.9,
              cy - Math.sin(a) * radius * 0.9,
              radius * pick(0.12, 0.32)
            );
          })
        );
      })
      .join("") + ovalLoop(148, -19, 208, 22);
  // Share the outline between the clipping path and each rim of light.
  const puff = (color: string, dx: number, dy: number) =>
    `<use xlink:href="#puff${seed}" fill="${color}" x="${dx}" y="${dy}"/>`;
  const inside = clip(
    `bank${seed}`,
    `<path id="puff${seed}" d="${bank}"/>`,
    rect(-66, -180, 455, 205, paint("suncloud")) +
      fade(0.7, puff("#f48970", -8, 4)) +
      fade(0.7, puff("#d66770", -14, 11)) +
      fade(0.62, puff("#835d85", -30, 36)) +
      fade(
        0.9,
        path(
          "M-70 -125Q-8 -63 47 -64Q62 -115 119 -116Q105 -110 107 -98Q168 -100 186 -58Q211 -77 226 -47Q218 -48 200 -23Q190 -32 160 -38Q154 -52 112 -43Q78 -49 67 -28L44 -31L-70 -18Z",
          "#bb7d98"
        )
      ) +
      fade(
        0.75,
        path(
          "M-29 -48Q40 -49 52 -28Q76 -43 100 -29Q130 -41 147 -20Q205 -18 220 -3H-40Z",
          "#8d6a86"
        )
      ) +
      repeat(45, (i) => {
        const sx = pick(-40, 344);
        const sy = pick(-37, 1);
        const w = pick(6, 90);
        return fade(
          n(pick(0.18, 0.53)),
          oval(sx, sy, w, pick(0.5, 2.5), i % 2 ? "#ffae85" : "#ffd58a")
        );
      })
  );
  return group(
    `translate(${x} ${y}) scale(${flip ? -size : size} ${size})`,
    clip(
      `ledge${seed}`,
      path("M-100 -220H390V0L154 3L117 1L83 5H-100Z", "#000"),
      puff("#ffe7a4", 1, -3.2) + inside
    ) +
      fade(
        0.83,
        line("M-65 4Q64 2 155 5M167 5L361 0M292 -6L407 -9", "#ffde95", 2)
      ) +
      repeat(12, (i) =>
        oval(
          pick(-50, 318),
          pick(4, 17),
          pick(8, 41),
          pick(0.55, 1.75),
          i % 3 ? "#ffbb88" : "#ffda98"
        )
      )
  );
}

export function clouds() {
  const pick = random(31_087);
  return (
    gradient("suncloud", ["#ffbd70", "#ff9960", "#ffdc87", "#fff4a8"]) +
    group("translate(0 42) scale(1 0.82)", cloud(931, 944, 216, 1.33)) +
    cloud(617, 2100, 201, 1.28, true) +
    group("translate(0 -35) scale(1 1.14)", cloud(29, 1802, 281, 0.95, true)) +
    group("translate(0 130) scale(1.34 0.46)", cloud(412, 890, 277, 0.45)) +
    group("translate(0 32) scale(1 0.63)", cloud(2315, 1504, 195, 0.33, true)) +
    fade(
      0.6,
      repeat(78, (i) => {
        const x = pick(947, 1952);
        const y = pick(290, 419);
        const len = n(pick(7, 148));
        return move(
          x,
          y,
          path(
            `M0 0Q${len / 4} -${n(pick(1, 5))} ${len} 0L${n(len * 0.35)} 1Z`,
            i % 3 ? "#ffecab" : "#ea8580"
          )
        );
      })
    )
  );
}

function outcrop(
  seed: number,
  d: string,
  shadow: string,
  sunlit: string,
  x: number,
  w: number,
  bottom: number
) {
  const pick = random(seed);
  return (
    path(d, shadow) +
    clip(
      `rock${seed}`,
      path(d, "#000"),
      repeat(140, (i) => {
        const cx = n(pick(x, x + w));
        const y = n(pick(bottom - 143, bottom));
        const h = n(pick(10, 78));
        return fade(
          n(pick(0.15, 0.65)),
          path(
            `M${cx} ${y}l-${n(pick(3, 30))} ${h}l${n(pick(4, 26))} -${n(h * 0.35)}Z`,
            i % 3 ? sunlit : shadow
          )
        );
      }) +
        repeat(420, (i) => {
          const r = pick(0.5, 4);
          return fade(
            0.68,
            oval(
              pick(x, x + w),
              pick(bottom - 130, bottom),
              r * 1.5,
              r,
              i % 4 ? shadow : sunlit
            )
          );
        })
    ) +
    oval(x + w * 0.5, bottom, w / 2, 1.8, "#ffe9b3")
  );
}

export function islands() {
  return (
    path(
      "M919 357Q1022 374 1079 354L1138 338L1160 334L1222 296L1235 299L1249 291L1258 297L1299 340L1312 343L1343 368L1368 376Q1401 394 1440 401L1469 424H919Z",
      "#aa7487"
    ) +
    path(
      "M1249 291L1258 297L1299 340L1312 343L1343 368L1368 376Q1401 394 1440 401L1457 419L1340 395L1314 376L1288 366L1310 374L1276 337L1286 363L1265 331Z",
      "#e7927d"
    ) +
    line(
      "M1247 295L1220 341L1203 355M1252 307L1272 355L1298 380M1223 317L1194 343M1274 347L1307 374",
      "#8a6981",
      2
    ) +
    fade(
      0.43,
      path(
        "M995 357Q1207 343 1327 366L1187 368L1396 377L1126 381L958 378Z",
        "#ffb187"
      )
    ) +
    outcrop(
      318,
      "M913 309L1038 327L1113 358L1177 359L1217 380L1241 378L1270 403L1307 409L1331 426H916Z",
      "#676281",
      "#c88081",
      916,
      423,
      426
    ) +
    outcrop(
      3012,
      "M1527 424L1569 404L1593 402L1626 386L1674 390L1714 368L1732 359L1762 369L1816 340L1847 344L1941 278L2112 265V431Z",
      "#88617b",
      "#eb9271",
      1528,
      604,
      428
    ) +
    outcrop(
      138,
      "M1600 440L1625 428L1637 412L1663 403L1677 410L1694 408L1712 393L1752 372L1765 371L1803 342L1837 343L1893 314L1930 262L2129 260V449Z",
      "#414569",
      "#ad6761",
      1600,
      518,
      441
    )
  );
}

export function ocean() {
  const pick = random(4001);
  const ripples = repeat(1380, (i) => {
    const y = n(pick(421, 715));
    const depth = (y - 420) / 300;
    const w = n(pick(2, 36 + depth * 65));
    const h = n(pick(0.2, 1.6 + depth * 4.5));
    const tint = ["#77c6bd", "#254161", "#fffac7"][i % 4] ?? "#77c6bd";
    return move(
      pick(951, 2101),
      y,
      fade(
        n(pick(0.08, 0.46)),
        path(
          `M-${n(w / 3)} 0l${n(w / 2)} -${h}L${w} 0L${n(w / 4)} ${n(h / 2)}Z`,
          tint
        )
      )
    );
  });
  return (
    gradient("tide", [
      [0, "#fb9b6b"],
      [0.09, "#ce8173"],
      [0.25, "#806781"],
      [0.53, "#397382"],
      [0.78, "#449998"],
      [1, "#243e61"],
    ]) +
    rect(940, 420, 1170, 330, paint("tide")) +
    line("M940 421H2108", "#ffe19f", 2) +
    ripples
  );
}

export function glints() {
  const pick = random(159);
  return (
    glow("shine", "#ffba46", 0.82) +
    oval(1482, 517, 147, 215, paint("shine")) +
    repeat(223, (i) => {
      const offset = n(pick(0, 245));
      const spread = 38 + offset * 0.47;
      const dx = n(pick(-spread, spread));
      const color = i % 3 ? "#fff5ab" : "#ffad43";
      const r = n(pick(1.5, 41) * (1.3 - Math.abs(dx / spread)));
      return fade(
        n(pick(0.55, 1)),
        oval(1482 + dx, 422 + offset, r, pick(0.6, 2.6), color)
      );
    }) +
    repeat(16, () =>
      star(pick(1418, 1545), pick(428, 590), pick(2, 9), "#fffdd7")
    )
  );
}

export function skiff() {
  return move(
    1333,
    467,
    fade(
      0.48,
      path("M-55 2H59L16 8L44 10L0 19L-8 13L-42 9L-17 7Z", "#4d3755")
    ) +
      line("M-49 2L-32 6L34 4L60 0M-59 8L-35 9M-2 10H40", "#ffda92", 1.6) +
      line(
        "M-4 -65V-6M-32 -5L-4 -63L24 -5M24 -4L10 -39L42 -5",
        "#452f3b",
        1.8
      ) +
      path("M-6 -57Q-34 -43 -39 -16L-6 -11Z", "#ef8150", "#722f30", 1.3) +
      path("M-3 -61Q25 -41 27 -17L-3 -9Z", "#fff1bd", "#72403c", 1.4) +
      path("M-1 -54Q16 -37 20 -20L-1 -14Z", "#ffb458") +
      path("M-4 -64L-18 -62L-5 -58Z", "#c7442b") +
      path("M-58 -11Q-16 -5 54 -11L40 0Q7 6 -37 1Z", "#432230", ink, 2) +
      line("M-44 -7Q-8 -3 42 -7", "#c57a48", 2.4) +
      rect(-15, -13, 22, 6, "#7f4334", 1, ink, 1.3)
  );
}

export function beach() {
  const pick = random(2813);
  // The palms on the opposite shore have the same silhouette at different
  // scales. Each grove references a shared drawing, retaining fine leaf tips.
  const palms = repeat(
    3,
    (i) => `<g id="palm-${i}">${coconut(218 + i * 7)}</g>`
  );
  const tree = (index: number) => `<use xlink:href="#palm-${index % 3}"/>`;
  return (
    `<defs>${palms}</defs>` +
    outcrop(
      697,
      "M920 302Q968 268 990 290L1023 345L1075 353L1102 386L1112 414L1155 420L1185 449L1167 474H920Z",
      "#394055",
      "#b06042",
      930,
      266,
      473
    ) +
    outcrop(
      974,
      "M1914 338Q1850 342 1817 402L1767 413L1755 438L1712 451L1682 483L1695 500H2119V305Z",
      "#343849",
      "#867044",
      1681,
      398,
      499
    ) +
    path(
      "M2070 434Q1920 468 1817 476C1637 488 1743 510 1648 540S1597 602 1354 642Q1075 688 1065 733H2130Z",
      "#ffe4b2"
    ) +
    path(
      "M2070 448Q1938 468 1820 478C1650 492 1750 516 1656 545S1590 611 1361 649Q1113 690 1068 746H2130Z",
      "#e2a264"
    ) +
    path(
      "M2080 473Q1920 476 1777 493Q1691 516 1799 520Q1631 554 1672 579Q1707 596 1518 635L1382 678L1748 657L2093 652Z",
      "#f7bf76"
    ) +
    line(
      "M1272 654L1366 644M1548 592Q1607 564 1653 542M1669 523L1686 515",
      "#ffe6b7",
      2.7
    ) +
    fade(
      0.63,
      repeat(120, (i) => {
        const t = pick(0, 1);
        const x = 1700 - 370 * t ** 2;
        const y = 520 + 136 * t - 16 * pick();
        return oval(
          x + pick(-25, 29),
          y,
          pick(1, 11),
          pick(0.5, 2.1),
          i % 5 ? "#fff0c8" : "#389a95"
        );
      })
    ) +
    repeat(8, (i) =>
      move(
        1730 + i * 43,
        488 + pick(-8, 12),
        tree(i),
        pick(-14, 17),
        pick(0.16, 0.32)
      )
    ) +
    repeat(16, (i) =>
      move(
        947 + i * 12,
        465 + pick(-4, 14),
        tree(i + 1),
        pick(-20, 17),
        pick(0.09, 0.24)
      )
    )
  );
}

function frond(
  length: number,
  drop: number,
  seed: number,
  shadow: string,
  light: string
) {
  const pick = random(seed);
  const curve = (t: number) => drop * t - Math.sin(t * Math.PI) * length * 0.32;
  const leaflets = repeat(38, (i) => {
    const t = (i + 1) / 40;
    const x = n(length * t);
    const y = n(curve(t));
    const h = n(
      (0.2 + Math.sin(t ** 0.77 * Math.PI)) * pick(33, 66) * (length / 250)
    );
    const dx = n(h * (0.78 - t * 0.52) * pick(0.4, 1.3));
    const w = n(pick(6, 15));
    return path(
      `M${n(x - 4)} ${y}Q${n(x + dx)} ${n(y + h * 0.32)} ${n(x + dx * 0.87)} ${n(y + h)}Q${n(x + dx + w * 0.69)} ${n(y + h * 0.39)} ${n(x + w)} ${n(curve(t + 0.026))}Z`,
      i % 7 ? shadow : light
    );
  });
  const spine = `M0 0 ${repeat(36, (i) => `L${n(((i + 1) * length) / 36)} ${n(curve((i + 1) / 36))} `)}`;
  return leaflets + line(spine, shadow, 6) + line(spine, light, 1.6);
}

function coconut(seed: number) {
  return (
    path("M-10 4Q-4 -196 -75 -348L-64 -350Q10 -204 16 4Z", "#362638") +
    move(
      -69,
      -345,
      repeat(8, (i) => {
        const sign = i % 2 ? -1 : 1;
        return group(
          `scale(${sign} 1) rotate(${-32 + Math.floor(i / 2) * 26})`,
          frond(119 + i * 9, 36, seed + i, "#2a3344", "#71503c")
        );
      })
    )
  );
}

export function palm() {
  const pick = random(817);
  return (
    path(
      "M1960 594Q1923 348 1778 154L1791 138Q1941 317 1999 587Z",
      "#342539",
      ink,
      4
    ) +
    path("M1959 574Q1923 348 1778 154L1785 151Q1918 322 1968 563Z", "#9d563b") +
    repeat(17, (i) => {
      const t = (i + 1) / 18;
      return move(
        1781 + 290 * t - 114 * t * t,
        151 + 376 * t + 48 * t * t,
        line(`M-1 0Q14 2 ${13 + i * 0.72} -11`, "#211d32", pick(2, 6)),
        9
      );
    })
  );
}

// Split the silhouette at the crown. Each frond retains its attachment
// to the same point, even when the wind bends the outer leaves.
export function crown(front: boolean) {
  const pick = random(37_641);
  return move(
    1782,
    147,
    repeat(12, (i) => {
      const sign = i % 2 ? -1 : 1;
      const facing = -55 + Math.floor(i / 2) * 20 + pick(-7, 7);
      const dark = ["#283047", "#253844", "#213244", "#232b37"][i % 4] ?? ink;
      const length = pick(189, 276);
      const fall = pick(8, 68);
      if ((i % 3 === 1 || i === 9) !== front) {
        return "";
      }
      return group(
        `scale(${sign} 1) rotate(${facing})`,
        frond(length, fall, i + 472, dark, "#525537")
      );
    }) +
      (front
        ? dot(2, 1, 13, "#423039") +
          dot(-13, 10, 9, "#574232") +
          dot(9, 13, 9, "#392532")
        : "")
  );
}
