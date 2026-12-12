import { find, paint } from "./elements.ts";
import { compactRenderer } from "./raster.ts";
import { buoyancy, surf } from "./waves.ts";
import type { Climate } from "./weather.ts";
import { seasonOf, sunlight } from "./weather.ts";

const fraction = (value: number) => value - Math.floor(value);
const tau = 2 * Math.PI;

function precipitation(
  ctx: CanvasRenderingContext2D,
  t: number,
  climate: Climate
) {
  const { weather } = climate;
  const storm = weather === "Storm";
  const snow = weather === "Snow";
  const rain = storm || weather === "Rain";
  if (!(rain || snow)) {
    return;
  }
  ctx.beginPath();
  const amount = storm ? 284 : 159;
  const wind = storm ? 0.48 : 0.14;
  const speed = snow ? 0.098 : 1.55;
  const streak = storm ? 34 : 22;
  for (let i = 0; i < amount; i += 1) {
    const seed = fraction(i * 0.618_039);
    const depth = 0.4 + seed;
    const dx = Math.sin(t * 0.92 + i) * 10;
    const y = fraction(i * 0.731 + t * depth * speed) * 700 - 29;
    const x = fraction(i * 0.372_91 - t * 0.04) * 1117 - (snow ? dx : wind * y);
    const px = (x + 1117) % 1117;
    if (snow) {
      ctx.moveTo(px + depth * 2.7, y);
      ctx.arc(px, y, depth * 2.7, 0, tau);
    } else {
      const length = depth * streak;
      ctx.moveTo(px, y);
      ctx.lineTo(px - wind * length, y + length);
    }
  }
  if (snow) {
    ctx.fillStyle = "rgba(251,252,255,.92)";
    ctx.fill();
  } else {
    ctx.lineWidth = 1.75;
    ctx.strokeStyle = storm ? "rgba(230,246,255,.6)" : "rgba(220,244,255,.53)";
    ctx.stroke();
  }
}

function breeze(ctx: CanvasRenderingContext2D, t: number, climate: Climate) {
  const season = seasonOf(climate.date, climate.forecast?.south);
  if (season === "Summer") {
    if (climate.weather !== "Clear") {
      return;
    }
    const dusk = climate.minute > 950 || climate.minute < 378;
    ctx.fillStyle = dusk ? "#fff887" : "#fff7c0";
    for (let i = 0; i < 20; i += 1) {
      const x = 168 + fraction(i * 0.71) * 632 + Math.cos(t * 0.51 + i) * 29;
      const y = 441 + fraction(i * 0.341) * 161 + Math.sin(t * 0.74 + i) * 21;
      ctx.globalAlpha =
        (dusk ? 0.66 : 0.23) * (0.63 + 0.37 * Math.sin(i * 3 + t * 2));
      ctx.beginPath();
      ctx.arc(x, y, dusk ? 2.45 : 1.75, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return;
  }
  if (season === "Winter") {
    return;
  }
  for (let i = 0; i < 15; i += 1) {
    const x =
      819 - fraction(t * 0.038 + i * 0.381) * 843 + Math.sin(i + t) * 41;
    const y = fraction(i * 0.756 + t * (0.053 + 0.006 * (i % 4))) * 644;
    ctx.beginPath();
    ctx.fillStyle = season === "Autumn" ? "#d96525" : "#ffcede";
    ctx.ellipse(
      x,
      y,
      5 + Math.cos(i + t * 2) * 4,
      3.8,
      Math.sin(t + i),
      0,
      tau
    );
    ctx.fill();
  }
}

function skyGlimmers(
  ctx: CanvasRenderingContext2D,
  t: number,
  daylight: number
) {
  // Specks of pollen drift sideways in daylight. At night, distant points
  // stay fixed in the sky and only vary in luminance.
  ctx.fillStyle = daylight > 0.4 ? "#ffedb9" : "#cee6ff";
  const night = 1 - daylight;
  for (let i = 0; i < 17; i += 1) {
    const seed = i * 19.83;
    const shimmer = Math.sin(t * (0.75 + 0.27 * (i % 5)) + seed);
    const x =
      70 +
      672 * fraction(0.6187 * i) +
      daylight * 24 * Math.sin(seed + t * 0.29);
    const y =
      84 +
      108 * fraction(0.271 * i) +
      daylight * (85 + 24 * Math.cos(seed + t * 0.37));
    const radius = (0.91 + 0.3 * (i % 4)) * (0.8 + 0.48 * shimmer);
    ctx.globalAlpha = (0.43 + 0.36 * shimmer) * (0.51 + night * 0.48);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fill();
    if (night > 0.5 && shimmer > 0.55) {
      ctx.globalAlpha *= (shimmer - 0.55) * 1.5;
      ctx.fillRect(x - 4, y - 0.55, 8, 1.1);
      ctx.fillRect(x - 0.55, y - 5, 1.1, 10);
    }
  }
  ctx.globalAlpha = 1;
}

function birds(ctx: CanvasRenderingContext2D, t: number) {
  ctx.strokeStyle = "#4a2d37";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const x = fraction(t * 0.039 + 0.245) * 1214 - 182 + i * 39;
    const y = 193 + Math.sin(i * 1.31 + t * 0.44) * 24 - i * 10;
    const glide = 0.5 + 0.5 * Math.sin(t * 1.64 + i * 0.88);
    const wing =
      4 + Math.sin(t * (6.6 + i * 0.31) + i * 0.64) * (1.3 + glide * 6.1);
    ctx.moveTo(x - 12, y - wing);
    ctx.quadraticCurveTo(x - 3, y - wing * 0.9, x, y);
    ctx.quadraticCurveTo(x + 2, y - wing * 0.7, x + 12, y - wing);
  }
  ctx.stroke();
}

export function atmosphere(root: HTMLElement, thunder: () => void) {
  const glass = root.querySelector<HTMLCanvasElement>("canvas.weather");
  const compact = compactRenderer();
  const prepare = (
    canvas: HTMLCanvasElement | null,
    width: number,
    height: number
  ) => {
    if (!canvas) {
      return;
    }
    if (compact) {
      canvas.width = Math.round(width * 0.56);
      canvas.height = Math.round(height * 0.56);
    }
    const context = canvas.getContext("2d", { willReadFrequently: compact });
    context?.setTransform(
      canvas.width / width,
      0,
      0,
      canvas.height / height,
      0,
      0
    );
    return context;
  };
  const ctx = prepare(glass, 993, 657);
  const sea = prepare(
    root.querySelector<HTMLCanvasElement>("canvas.ripples"),
    993,
    242
  );
  const night = paint(root, "night");
  const morning = find(root, ".morning");
  const midday = find(root, ".midday");
  const overcastSky = find(root, ".overcast");
  const lagoon = find(root, ".lagoon");
  const sun = paint(root, "sun"),
    water = paint(root, "water");
  const clouds = paint(root, "clouds"),
    rays = paint(root, "rays"),
    sparkle = paint(root, "glints");
  const light = find(root, ".light"),
    lamplight = find(root, ".lamplight");
  const bulb = paint(root, "bulb");
  const ship = paint(root, "skiff");
  const boatTarget = find(root, ".hit-ship");

  let elapsed = 0;
  let swell = 0;
  let breezeSpeed = 1;
  let last = 0;
  let frame = 0;
  let enabled = false;
  let inView = true;
  let climate: Climate;
  let solar: ReturnType<typeof sunlight>;
  let lastStrike = -1;

  function illuminate() {
    const { daylight, noon, sun: direct, golden, overcast, x, y } = solar;
    const nightfall = 1 - daylight;
    const snow = climate.weather === "Snow";
    morning.style.opacity = String(solar.morning);
    midday.style.opacity = String(noon);
    night.style.opacity = String(nightfall);
    overcastSky.style.opacity = String(overcast * (snow ? 1 : 0.86));
    lagoon.style.opacity = String(
      Math.min(0.88, 0.76 * noon + 0.43 * overcast + 0.24 * solar.morning)
    );
    clouds.style.opacity = String(Math.min(1, daylight + 0.19 + overcast));
    clouds.style.filter = `saturate(${(1 - overcast * 0.92) * (1 - noon * 0.85)}) brightness(${1 + noon * 0.69 - overcast * 0.28})`;
    water.style.filter = `saturate(${1 - nightfall * 0.66}) brightness(${1 - nightfall * 0.55})`;
    sun.style.opacity = String(direct);
    sun.style.transform = `translate(${(x - 1482) / 3.6}%,${(y - 378) / 3.6}%)`;
    sparkle.style.opacity = String((direct * 0.88 + 0.12) * (1 - noon * 0.36));
    sparkle.style.translate = `${((x - 1482) * daylight) / 4.55}% 0`;
    sparkle.style.filter = `saturate(${1 - noon * 0.74 - nightfall * 0.95})`;
    rays.style.opacity = String(golden * 0.86 + direct * noon * 0.18);
    rays.style.translate = `${(x - 1482) / 14.56}% ${((y - 378) * daylight) / 9.42}%`;
    const skyLight = noon > 0.5 ? "50,119,186" : "16,17,59";
    const tint = snow ? "93,132,180" : skyLight;
    const shade = Math.min(
      0.71,
      0.55 * nightfall + 0.32 * overcast + 0.109 * noon
    );
    light.style.backgroundColor = `rgba(${tint},${shade})`;
    bulb.style.opacity = climate.lamp ? "1" : "0";
    lamplight.style.opacity = climate.lamp
      ? String(0.07 + nightfall * 0.72 + overcast * 0.42)
      : "0";
    root.dataset.lamp = String(climate.lamp);
    root.dataset.weather = climate.weather;
    root.dataset.season = seasonOf(climate.date, climate.forecast?.south);
    root.dataset.night = String(nightfall > 0.65);
    root.style.setProperty("--wind", String(Math.sqrt(solar.wind)));
    root.style.setProperty("--sway", `${Math.round(6400 / solar.wind)}ms`);
  }

  function lightning(surface: CanvasRenderingContext2D) {
    const cycle = 8450;
    const elapsedSinceStrike = (elapsed % cycle) - 3100;
    if (elapsedSinceStrike < 0 || elapsedSinceStrike > 460) {
      light.style.opacity = "1";
      return;
    }
    const intensity = Math.exp(-elapsedSinceStrike / 117);
    const strike = Math.floor(elapsed / cycle);
    if (lastStrike !== strike) {
      lastStrike = strike;
      thunder();
    }
    surface.fillStyle = `rgba(230,240,255,${intensity * 0.65})`;
    surface.fillRect(0, 0, 993, 657);
    surface.strokeStyle = `rgba(250,248,255,${intensity})`;
    surface.lineWidth = 3.5;
    surface.beginPath();
    surface.moveTo(519, 0);
    surface.lineTo(464, 103);
    surface.lineTo(472, 139);
    surface.lineTo(435, 192);
    surface.lineTo(479, 173);
    surface.lineTo(399, 345);
    surface.stroke();
    light.style.opacity = String(1 - intensity * 0.8);
  }

  function paintAir() {
    if (!(ctx && glass)) {
      return;
    }
    const t = elapsed / 1000;
    ctx.clearRect(0, 0, 993, 657);
    if (climate.weather === "Clouds" || climate.weather === "Storm") {
      ctx.fillStyle =
        climate.weather === "Storm"
          ? "rgba(13,17,50,.41)"
          : "rgba(89,101,142,.17)";
      ctx.fillRect(0, 0, 993, 657);
    }
    if (sea) {
      surf(sea, swell, solar);
    }
    if (solar.overcast < 0.5) {
      skyGlimmers(ctx, t, solar.daylight);
      if (solar.daylight > 0.32) {
        birds(ctx, t);
      }
    }
    breeze(ctx, t, climate);
    precipitation(ctx, t, climate);
    if (climate.weather === "Storm" && enabled) {
      lightning(ctx);
    }
    const boat = buoyancy(swell, breezeSpeed);
    const offset = `${boat.drift / 1.46}% ${boat.heave / 0.98}%`;
    ship.style.translate = offset;
    boatTarget.style.translate = offset;
    ship.style.rotate = `${boat.roll}rad`;
  }
  function tick(now: number) {
    const delta = last ? Math.min(now - last, 120) : 0;
    elapsed += delta;
    // Integrate speed rather than rescaling absolute time when a live
    // weather report arrives. The boat stays on the same wave.
    breezeSpeed +=
      (Math.sqrt(solar.wind) - breezeSpeed) * (1 - Math.exp(-delta / 1200));
    swell += (delta * breezeSpeed) / 1000;
    last = now;
    paintAir();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    if (enabled && inView && !frame && !document.hidden) {
      frame = requestAnimationFrame(tick);
    } else if (!(enabled && inView) || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry?.isIntersecting ?? false;
    sync();
  });
  if (glass) {
    observer.observe(glass);
  }

  return {
    change: (value: Climate, play: boolean) => {
      if (
        enabled === play &&
        climate &&
        value.weather === climate.weather &&
        value.date === climate.date &&
        value.live === climate.live &&
        value.forecast === climate.forecast &&
        value.minute === climate.minute &&
        value.lamp === climate.lamp
      ) {
        return;
      }
      climate = value;
      solar = sunlight(climate);
      enabled = play;
      light.style.opacity = "1";
      illuminate();
      paintAir();
      sync();
    },
    close: () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
