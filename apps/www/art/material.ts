import {
  dot,
  fade,
  gradient,
  ink,
  line,
  move,
  n,
  oval,
  ovalLoop,
  paint,
  path,
  pattern,
  random,
  rect,
  repeat,
} from "./ink.ts";

export function wood(
  id: string,
  base: string,
  dark: string,
  light: string,
  angle = 0
) {
  const pick = random(215);
  const cuts = repeat(35, (i) => {
    const y = n(pick(0, 116));
    const x = n(pick(-45, 271));
    const w = n(pick(22, 234));
    const h = n(pick(-5, 5));
    return path(
      `M${x} ${y}q${w * 0.44} ${h} ${w} ${n(h / 2)}q-${w * 0.67} ${n(-h / 2 + pick(0.7, 3.5))} -${w} ${n(-h / 2)}`,
      i % 4 === 0 ? light : dark
    );
  });
  const knot = move(
    85,
    39,
    repeat(5, (i) => {
      const w = 12 + i * 18;
      const h = 2 + i * 2.4;
      return line(
        `M-${w} 0C-35 2 -19 -${h} 0 -${h}C18 -${h} 22 0 ${w} 1M-${w} 1C-28 1 -20 ${h} 0 ${h}S30 1 ${w} 2`,
        dark,
        0.8
      );
    }) + oval(0, 0, 7, 1.8, dark)
  );
  return pattern(
    id,
    320,
    116,
    rect(0, 0, 321, 117, base) +
      fade(0.36, cuts + knot) +
      fade(0.32, move(241, 97, knot, 180, 0.45)),
    `rotate(${angle})`
  );
}

export function weave(id: string, color: string, shadow: string, size = 10) {
  return pattern(
    id,
    size,
    size,
    rect(0, 0, size + 1, size + 1, color) +
      fade(0.23, line(`M0 0H${size}M0 0V${size}`, shadow, 1.5)) +
      fade(0.17, line(`M2 2H${size - 1}M2 2V${size - 1}`, "#fff4c4", 1.3)),
    "rotate(-12)"
  );
}

export function flecks(
  id: string,
  seed: number,
  dark: string,
  light: string,
  amount: number
) {
  const pick = random(seed);
  // Keep the original scattering and grain sizes. Group similar tones so
  // a close-up of the cork doesn't need thousands of compositing groups.
  const shavings = new Array<string>(20).fill("");
  for (let i = 0; i < amount; i += 1) {
    const radius = pick(0.4, 1.5);
    const tone = Math.floor(pick(0, 10));
    const index = 2 * tone + (i % 5 > 1 ? 0 : 1);
    const x = pick(0, 157);
    const y = pick(0, 131);
    shavings[index] += ovalLoop(x, y, radius * pick(0.8, 2), radius);
  }
  const grain = shavings.map((loops, index) => {
    const opacity = n(0.17 + Math.floor(index / 2) * 0.048);
    return fade(opacity, path(loops, index % 2 ? light : dark));
  });
  return pattern(id, 157, 131, grain.join(""));
}

export function metalPin(x: number, y: number, radius = 7, color = "#c04328") {
  return (
    oval(x - 3, y + 6, radius * 1.2, radius, "#6a3b2e") +
    dot(x, y, radius, color, ink, 1.4) +
    dot(x + 2, y - 2, radius * 0.36, "#ffde94")
  );
}

export function rim(id: string) {
  return gradient(
    id,
    [
      [0, "#ffe4a0", 0],
      [0.78, "#ffc16b", 0.17],
      [1, "#ffde88", 0.75],
    ],
    1,
    0
  );
}

export const timber = () =>
  wood("walnut", "#70402d", "#321720", "#ef9751") +
  wood("oak", "#b3693e", "#6d3224", "#ffcb79") +
  wood("goldwood", "#e59647", "#9d4e2c", "#ffe4a2") +
  wood("upright", "#8e5033", "#4b2421", "#eaa361", 90) +
  wood("darkwood", "#4f2c2a", "#251625", "#9b5231") +
  rim("rim");

export function plank(
  x: number,
  y: number,
  w: number,
  h: number,
  color = "oak"
) {
  return (
    rect(x, y, w, h, paint(color), 3, ink, 3) +
    line(`M${x + 2} ${y + h - 4}h${w - 4}`, "#502427", 3) +
    line(`M${x + 2} ${y + 2}h${w - 4}`, "#ecac63", 2)
  );
}
