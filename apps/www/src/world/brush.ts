import type { Focus } from "./texture.ts";
import { illustration } from "./texture.ts";

type Context = CanvasRenderingContext2D;
export type Draw = (ctx: Context) => void;

export interface Size {
  readonly h: number;
  readonly w: number;
}

const number = Number.parseFloat;

function dial(node: Element, size: number): Draw {
  const hands = [...node.querySelectorAll("path")].map((path) => {
    const sweep = path.classList.contains("second")
      ? getComputedStyle(path)
      : undefined;
    return {
      angle: () =>
        number(
          sweep?.rotate ?? path.getAttribute("transform")?.slice(7) ?? "0"
        ) || 0,
      color: path.getAttribute("stroke") ?? "#271922",
      width: number(path.getAttribute("stroke-width") ?? "4"),
      shape: new Path2D(path.getAttribute("d") ?? ""),
    };
  });
  return (ctx) => {
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 100, size / 100);
    ctx.lineCap = "round";
    for (const hand of hands) {
      ctx.save();
      ctx.rotate((hand.angle() * Math.PI) / 180);
      ctx.strokeStyle = hand.color;
      ctx.lineWidth = hand.width;
      ctx.translate(-50, -50);
      ctx.stroke(hand.shape);
      ctx.restore();
    }
    ctx.fillStyle = "#ffe4ab";
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#271922";
    ctx.lineWidth = 2.8;
    ctx.stroke();
  };
}

function gradient(
  ctx: Context,
  w: number,
  h: number,
  colors: readonly string[]
) {
  const fill = ctx.createLinearGradient(0, 0, 0, h);
  for (const [index, color] of colors.entries()) {
    fill.addColorStop(index / (colors.length - 1), color);
  }
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);
}

const skies = {
  morning: ["#504676", "#8576ac", "#fd9b9e", "#ffcc7b"],
  midday: ["#2565a2", "#4db4dc", "#abebef", "#e0ffef"],
  overcast: ["#243750", "#557490", "#96aaba", "#ffcc9a"],
  lagoon: ["#5aa8cb", "#2589b3", "#20a8b1", "#93dac2"],
};

function radialMask(
  c: Context,
  x: number,
  y: number,
  rx: number,
  ry: number,
  center: string,
  edge: string
) {
  c.save();
  c.translate(c.canvas.width * x, c.canvas.height * y);
  c.scale(c.canvas.width * rx, c.canvas.height * ry);
  const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  fill.addColorStop(0, center);
  fill.addColorStop(1, edge);
  c.fillStyle = fill;
  c.fillRect(-10, -10, 20, 20);
  c.restore();
}

// Composite the room tint and the pools of lamplight once at their own
// resolution. Even while panning, only one translucent layer spans the
// screen. Keep the filament and directional rays at their native detail.
function exposure(node: Element, box: Size): Draw | undefined {
  const light = node.querySelector(".light");
  const lamp = node.querySelector(".lamplight");
  const mask = document.createElement("canvas");
  mask.width = 480;
  mask.height = 264;
  const c = mask.getContext("2d", { willReadFrequently: true });
  if (!(light && lamp && c)) {
    return;
  }
  const shade = getComputedStyle(light);
  const glow = getComputedStyle(lamp);
  const root = node.closest("main");
  let key = "";
  return (ctx) => {
    const lit = root?.dataset.lamp === "true";
    const next = [lit, shade.backgroundColor, shade.opacity, glow.opacity].join(
      "|"
    );
    if (next !== key) {
      key = next;
      c.clearRect(0, 0, mask.width, mask.height);
      c.fillStyle = shade.backgroundColor;
      c.globalAlpha = Number(shade.opacity);
      c.fillRect(0, 0, mask.width, mask.height);
      if (lit) {
        c.globalAlpha = 1;
        c.globalCompositeOperation = "destination-in";
        radialMask(c, 0.52, 0.32, 0.2, 0.44, "transparent", "black");
        radialMask(c, 0.54, 0.66, 0.22, 0.17, "#0005", "black");
        c.globalCompositeOperation = "source-over";
        c.globalAlpha = Number(glow.opacity);
        radialMask(c, 0.5617, 0.2011, 0.11, 0.22, "#ffb04769", "transparent");
        radialMask(c, 0.53, 0.66, 0.19, 0.15, "#ffcf6d30", "transparent");
      }
    }
    ctx.drawImage(mask, 0, 0, box.w, box.h);
  };
}

export function brush(
  node: Element,
  style: CSSStyleDeclaration,
  b: Size,
  image: HTMLImageElement | undefined,
  focus: Focus
): Draw | undefined {
  const { w, h } = b;
  if (node instanceof HTMLCanvasElement) {
    return (ctx) => ctx.drawImage(node, 0, 0, w, h);
  }
  if (node instanceof SVGSVGElement) {
    return dial(node, w);
  }
  if (node.classList.contains("exposure")) {
    return exposure(node, b);
  }
  if (node.matches(".steam i")) {
    return (ctx) => {
      ctx.beginPath();
      ctx.strokeStyle = "#fff7cd";
      ctx.lineWidth = 1.6;
      ctx.moveTo(w / 2, h);
      ctx.quadraticCurveTo(-w / 2, h / 2, w / 2, 0);
      ctx.stroke();
    };
  }
  if (!image) {
    const sky = Object.entries(skies).find(([name]) =>
      node.classList.contains(name)
    );
    if (sky) {
      return (ctx) =>
        gradient(
          ctx,
          w,
          node.classList.contains("lagoon") ? h : h * 0.65,
          sky[1]
        );
    }
    return;
  }
  return illustration(node, style, b, image, focus);
}
