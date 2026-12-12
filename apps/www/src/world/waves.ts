import type { sunlight } from "./weather.ts";

type Sun = ReturnType<typeof sunlight>;

const fraction = (value: number) => value - Math.floor(value);

// The water plane starts at the horizon. Foam is drawn behind the beach,
// so the moving water breaks against the shoreline and stays off the sand.
export function surf(ctx: CanvasRenderingContext2D, t: number, sun: Sun) {
  const roughness = Math.sqrt(sun.wind);
  const phase = t * roughness;
  const night = 1 - sun.daylight;
  const center = (sun.x - 998) * (1 - night) + 484 * night;
  ctx.clearRect(0, 0, 993, 242);
  const reflection = sun.noon > 0.5 ? "#e7fffb" : "#fff7c0";
  ctx.strokeStyle = night > 0.5 ? "#bfedff" : reflection;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  for (let bank = 0; bank < 4; bank += 1) {
    ctx.beginPath();
    for (let i = 0; i < 26; i += 1) {
      const index = i + bank * 26;
      const d = fraction(index * 0.618_039);
      const y = 4 + d * 218 + Math.sin(phase * 1.22 + index) * 2 * roughness;
      const x =
        center +
        (fraction(index * 0.712_79) - 0.5) * (94 + 199 * d) +
        Math.sin(phase * 0.93 + index) * 12;
      const w =
        (3 + Math.sin(phase * 2.35 + index * 2.1) * 2.5) * (2 + d * 4.8);
      ctx.moveTo(x - w / 2, y);
      ctx.quadraticCurveTo(x, y + 1.9, x + w / 2, y);
    }
    ctx.globalAlpha =
      (0.47 + 0.28 * Math.sin(phase * 1.72 + bank * 1.52)) *
      (1 - sun.overcast * 0.62);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i += 1) {
    const p = fraction(phase * 0.105 + i / 4);
    const shift = 72 * p;
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.74;
    ctx.lineWidth = 0.85 + 2 * p;
    ctx.beginPath();
    ctx.moveTo(136, 206 + shift);
    ctx.bezierCurveTo(
      453,
      203 + shift * 0.9,
      533,
      141 + shift * 0.9,
      597,
      121 + shift * 0.76
    );
    ctx.bezierCurveTo(
      682,
      94 + shift * 0.74,
      632,
      74 + shift * 0.55,
      803,
      52 + shift * 0.47
    );
    ctx.stroke();
    ctx.globalAlpha *= 0.28;
    ctx.lineWidth = 4 + 3.3 * p;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
