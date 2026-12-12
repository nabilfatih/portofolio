import { moon } from "#www/src/world/geometry";
import {
  dot,
  fade,
  glow,
  gradient,
  move,
  n,
  oval,
  paint,
  path,
  random,
  rect,
  repeat,
  star,
} from "./ink.ts";

export function night() {
  const pick = random(774_213);
  return (
    gradient("night", ["#100e2c", "#262555", "#525386", "#bd827b"]) +
    rect(930, -120, 1200, 888, paint("night")) +
    glow("milky", "#5467c5", 0.47) +
    oval(1178, 178, 466, 311, paint("milky")) +
    repeat(190, (i) =>
      fade(
        n(pick(0.32, 1)),
        dot(
          pick(959, 2061),
          pick(-99, 417),
          pick(0.35, 1.8),
          i % 4 ? "#fafff0" : "#bcceff"
        )
      )
    ) +
    repeat(22, () =>
      star(pick(1032, 1910), pick(6, 379), pick(2, 7), "#ffffdd")
    ) +
    glow("moonlight", "#83dcff", 0.57) +
    dot(moon.x, moon.y, 147, paint("moonlight")) +
    move(
      moon.x,
      moon.y,
      path("M2 -44A44 44 0 1 0 41 23A49 49 0 0 1 2 -44", "#fff7c0")
    )
  );
}

export function sunbeam() {
  return (
    glow("dazzle", "#ffe061", 0.55) +
    oval(1482, 378, 327, 246, paint("dazzle")) +
    glow("room-glow", "#ffb33f", 0.28) +
    oval(1219, 407, 591, 375, paint("room-glow")) +
    gradient(
      "sunlight",
      [
        [0, "#ffcf6a", 0],
        [0.65, "#ffb550", 0.21],
        [1, "#fff8a0", 0.08],
      ],
      1,
      0
    ) +
    path(
      "M1459 364L494 500L401 611L1502 374ZM1481 361L521 868L1022 734L1508 381Z",
      paint("sunlight")
    )
  );
}
