import type { sunlight } from "./weather.ts";

type Sun = ReturnType<typeof sunlight>;

const fraction = (value: number) => value - Math.floor(value);

// The long swell carries the hull. Shorter, crosswise ripples break up
// the reflection. The crest angle at the keel determines the boat's roll.
function longWave(t: number, x: number) {
  return (
    3.1 * Math.sin(t * 1.48 + x * 0.021) +
    1.35 * Math.sin(t * 2.63 - x * 0.039 + 0.8)
  );
}

export function buoyancy(t: number, wind: number) {
  const scale = 0.72 + wind * 0.28;
  const bow = longWave(t, 386);
  const stern = longWave(t, 284);
  return {
    heave: (bow + stern) * 0.5 * scale,
    roll: Math.atan2((bow - stern) * 0.72 * scale, 102),
    drift: 6.7 * Math.sin(t * 0.43) + 2.5 * Math.sin(t * 1.13),
  };
}

function reflection(ctx: CanvasRenderingContext2D, phase: number, sun: Sun) {
  const night = 1 - sun.daylight;
  const center = (sun.x - 998) * sun.daylight + 484 * night;
  const daylight = sun.noon > 0.5 ? "#edffff" : "#fff3b1";
  ctx.strokeStyle = night > 0.5 ? "#c1e6ff" : daylight;
  for (let bank = 0; bank < 5; bank += 1) {
    ctx.beginPath();
    for (let i = 0; i < 21; i += 1) {
      const index = i + bank * 21;
      const d = fraction(index * 0.618_039);
      const x =
        center +
        (fraction(index * 0.712_79) - 0.5) * (112 + 207 * d) +
        Math.sin(phase * 1.08 + index) * (9 + d * 17);
      const y = 5 + d * 206 + (0.32 + d) * longWave(phase + index, x);
      const half =
        (1.7 + Math.sin(phase * 2.71 + index * 2.1) * 1.51) * (1.3 + d * 5.3);
      ctx.moveTo(x - half, y);
      ctx.quadraticCurveTo(x, y + 2.5, x + half, y - 0.7);
    }
    ctx.lineWidth = 1.2 + bank * 0.48;
    ctx.globalAlpha =
      (0.54 + 0.36 * Math.sin(phase * 2.13 + bank * 1.52)) *
      (1 - sun.overcast * 0.66);
    ctx.stroke();
  }
}

function chop(ctx: CanvasRenderingContext2D, t: number, sun: Sun) {
  for (let band = 0; band < 4; band += 1) {
    ctx.strokeStyle = band % 2 ? "#fcf8df" : "#16394d";
    ctx.globalAlpha = (0.13 + band * 0.055) * (0.7 + 0.3 * sun.daylight);
    ctx.lineWidth = 1 + band * 0.55;
    ctx.beginPath();
    for (let i = 0; i < 18; i += 1) {
      const phase = i * 6.03 + band * 3.17;
      const depth = fraction(i * 0.754_88 + band * 0.31);
      const x =
        89 + fraction(phase * 0.285) * 670 + 26 * Math.sin(t * 0.56 + phase);
      const y = 12 + depth * 190 + longWave(t + phase * 0.37, x) * depth;
      const length =
        (13 + depth * 69) * (0.77 + 0.39 * Math.sin(t * 1.7 + phase));
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + length * 0.41,
        y + 1.6,
        x + length * 0.65,
        y - depth * 6,
        x + length,
        y - 1
      );
    }
    ctx.stroke();
  }
}

function breakers(ctx: CanvasRenderingContext2D, t: number, sun: Sun) {
  for (let wave = 0; wave < 4; wave += 1) {
    const p = fraction(t * 0.086 + wave * 0.25);
    const crest = Math.sin(p * Math.PI);
    const advance = 113 * p ** 1.48;
    ctx.beginPath();
    for (let i = 0; i <= 36; i += 1) {
      const u = i / 36;
      const x = 94 + u * 690 + p * 19;
      const y =
        138 -
        112 * u ** 2.6 +
        advance * (1 - u * 0.63) +
        3.5 * Math.sin(t * 1.16 + 9 * u + wave) +
        1.6 * Math.sin(22 * u - t * 1.73);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = sun.noon > 0.45 ? "#beffff" : "#fff1cb";
    ctx.lineWidth = 6 + 8 * p;
    ctx.globalAlpha = crest * 0.12;
    ctx.stroke();
    ctx.lineWidth = 0.8 + 3.7 * p;
    ctx.globalAlpha = crest * (0.37 + 0.41 * p);
    ctx.stroke();
    ctx.setLineDash([13, 5, 21, 31, 9, 83]);
    ctx.lineDashOffset = -t * 13 + 28 * wave;
    ctx.globalAlpha = crest * 0.41;
    ctx.lineWidth += 2.3;
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// Draw over the ocean but behind the beach, islands, palms and hull.
export function surf(ctx: CanvasRenderingContext2D, phase: number, sun: Sun) {
  ctx.clearRect(0, 0, 993, 242);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  chop(ctx, phase, sun);
  reflection(ctx, phase, sun);
  breakers(ctx, phase, sun);
  ctx.globalAlpha = 1;
}
