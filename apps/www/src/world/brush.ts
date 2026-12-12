type Context = CanvasRenderingContext2D;
export type Draw = (ctx: Context) => void;

export interface Size {
  readonly h: number;
  readonly w: number;
}

const number = Number.parseFloat;

function dial(node: Element, size: number): Draw {
  const hands = [...node.querySelectorAll("path")];
  return (ctx) => {
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 100, size / 100);
    ctx.lineCap = "round";
    for (const hand of hands) {
      ctx.save();
      ctx.rotate(
        (number((hand.getAttribute("transform") ?? "").slice(7)) * Math.PI) /
          180
      );
      ctx.strokeStyle = hand.getAttribute("stroke") ?? "#271922";
      ctx.lineWidth = number(hand.getAttribute("stroke-width") ?? "4");
      ctx.translate(-50, -50);
      ctx.stroke(new Path2D(hand.getAttribute("d") ?? ""));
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

// Bake a small illumination mask when the light changes. A full-size
// translucent surface per light is expensive on software compositors.
function light(node: Element, s: CSSStyleDeclaration, box: Size): Draw {
  const mask = document.createElement("canvas");
  mask.width = 480;
  mask.height = 264;
  const c = mask.getContext("2d", { willReadFrequently: true });
  const lamp = node.classList.contains("lamplight");
  const root = node.closest("main");
  let key = "";
  return (ctx) => {
    if (!c) {
      return;
    }
    const shade = s.backgroundColor;
    const lit = root?.dataset.lamp === "true";
    const next = shade + lit;
    if (next !== key) {
      key = next;
      c.clearRect(0, 0, 480, 264);
      if (!lamp) {
        c.fillStyle = shade;
        c.fillRect(0, 0, 480, 264);
      }
      if (lit) {
        if (!lamp) {
          c.globalCompositeOperation = "destination-in";
        }
        const glow = (
          x: number,
          y: number,
          rx: number,
          ry: number,
          color: string
        ) => {
          c.save();
          c.translate(480 * x, 264 * y);
          c.scale(480 * rx, 264 * ry);
          const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1);
          fill.addColorStop(0, color);
          fill.addColorStop(1, lamp ? "transparent" : "black");
          c.fillStyle = fill;
          c.fillRect(-10, -10, 20, 20);
          c.restore();
        };
        if (lamp) {
          glow(0.575, 0.21, 0.11, 0.22, "#ffb04769");
          glow(0.53, 0.66, 0.19, 0.15, "#ffcf6d30");
        } else {
          glow(0.52, 0.32, 0.2, 0.44, "transparent");
          glow(0.54, 0.66, 0.22, 0.17, "#0005");
        }
        c.globalCompositeOperation = "source-over";
      }
    }
    ctx.drawImage(mask, 0, 0, box.w, box.h);
  };
}

export function brush(
  node: Element,
  style: CSSStyleDeclaration,
  b: Size,
  image: HTMLImageElement | undefined
): Draw | undefined {
  const { w, h } = b;
  if (node instanceof HTMLCanvasElement) {
    return (ctx) => ctx.drawImage(node, 0, 0, w, h);
  }
  if (node instanceof SVGSVGElement) {
    return dial(node, w);
  }
  if (node.matches(".light,.lamplight")) {
    return light(node, style, b);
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
  if (node.classList.contains("p-features")) {
    const width = image.naturalWidth / 7;
    const height = image.naturalHeight / 5;
    return (ctx) => {
      const [x = "0", y = "0"] = style.backgroundPosition.split(" ");
      ctx.drawImage(
        image,
        width * Math.round(number(x) * 0.06),
        height * Math.round(number(y) * 0.04),
        width,
        height,
        0,
        0,
        w,
        h
      );
    };
  }
  const filters = node.matches(
    ".p-clouds,.p-water,.p-glints,.p-islands,.p-beach,.p-ivy,.p-palm"
  );
  if (filters) {
    // Tint each texture once per lighting change. Re-filtering a full
    // ocean or sky on every frame stalls software-backed WebViews.
    const tile = document.createElement("canvas");
    tile.width = image.naturalWidth;
    tile.height = image.naturalHeight;
    const c = tile.getContext("2d", { willReadFrequently: true });
    let last = "";
    return (ctx) => {
      const { filter } = style;
      if (!(c && filter) || filter === "none") {
        ctx.drawImage(image, 0, 0, w, h);
        return;
      }
      if (filter !== last) {
        c.clearRect(0, 0, tile.width, tile.height);
        c.filter = filter;
        c.drawImage(image, 0, 0);
        last = filter;
      }
      ctx.drawImage(tile, 0, 0, w, h);
    };
  }
  const shadow = node.classList.contains("p-shadow");
  return (ctx) => {
    if (shadow) {
      ctx.globalCompositeOperation = "multiply";
    }
    ctx.drawImage(image, 0, 0, w, h);
  };
}
