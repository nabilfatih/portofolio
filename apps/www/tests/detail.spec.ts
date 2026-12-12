import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { shapes } from "../src/world/layout.ts";

const bitmap = /\.webp\b/u;
const vector = /\.svg\b/u;

async function visitShelf(page: Page) {
  await page.keyboard.press("PageDown");
  await page.keyboard.press("PageDown");
  await page.keyboard.press("PageDown");
  await page.keyboard.press("PageDown");
  await page.keyboard.type("======");
}

test.use({
  deviceScaleFactor: 3,
  hasTouch: true,
  reducedMotion: "reduce",
  viewport: { width: 390, height: 844 },
});

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test("keeps the original paths at full zoom without requesting a second set of images", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 8 });
  });
  const requests = new Set<string>();
  page.on("request", (request) => {
    if (request.resourceType() === "image") {
      requests.add(request.url());
    }
  });
  await page.goto("/");
  await expect(page.locator(".viewport[data-developed]")).toBeAttached();
  const layers = page.locator("[data-plate]");
  const sources = () =>
    layers.evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).backgroundImage)
    );
  const initial = await sources();
  expect(initial).toHaveLength(Object.keys(shapes).length);
  expect(initial.every((url) => vector.test(url))).toBe(true);
  const loaded = new Set(requests);
  await visitShelf(page);
  await expect(page.locator(".p-spines")).toBeInViewport();
  const magnification = await page
    .locator(".lens")
    .evaluate(
      (element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).a
    );
  expect(magnification).toBeCloseTo(3.8, 2);
  expect(await sources()).toEqual(initial);
  expect(requests).toEqual(loaded);
});

test("only replaces the missing vector when an illustration request fails", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 8 });
  });
  await page.route("**/assets/features-*.svg", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".p-features")).toHaveCSS(
    "background-image",
    bitmap
  );
  await expect(page.locator(".p-portrait")).toHaveCSS(
    "background-image",
    vector
  );
  await expect(page.locator("main")).not.toHaveAttribute("data-static", "");
});

test("renders every fallback plate when the network blocks SVG", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 8 });
  });
  await page.route("**/assets/*.svg", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".viewport[data-developed]")).toBeAttached();
  const sources = await page
    .locator("[data-plate]")
    .evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).backgroundImage)
    );
  expect(sources).toHaveLength(Object.keys(shapes).length);
  expect(sources.every((url) => bitmap.test(url))).toBe(true);
  await page.locator(".hit-head").click();
  await expect(page.locator(".p-features")).not.toHaveCSS(
    "background-position-y",
    "0%"
  );
});

test("keeps the vector scene usable without a canvas context", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 2 });
    const get = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, ...input: unknown[]) {
        return this.classList.contains("surface")
          ? null
          : Reflect.apply(get, this, input);
      },
    });
  });
  await page.goto("/");
  await expect(page.locator(".p-spines")).toHaveCSS("background-image", vector);
  await expect(page.locator(".viewport")).not.toHaveAttribute(
    "data-raster",
    ""
  );
  await page.locator(".hit-head").click();
  const position = await page
    .locator(".p-features")
    .evaluate((feature) =>
      Number.parseFloat(getComputedStyle(feature).backgroundPositionY)
    );
  expect(position).toBeCloseTo(100 / 6, 2);
});

async function slowDisplay(page: Page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 2 });
    const request = window.requestAnimationFrame.bind(window);
    let previous = 0;
    let elapsed = performance.now();
    window.requestAnimationFrame = (draw) =>
      request((time) => {
        if (time !== previous) {
          previous = time;
          elapsed += 35;
        }
        draw(elapsed);
      });
  });
  await page.goto("/");
  await expect(page.locator(".viewport[data-raster]")).toBeAttached();
}

test("repaints the bulb after toggling the lamp on a stationary surface", async ({
  page,
}) => {
  await page.route("**/api/weather", (route) => route.fulfill({ status: 204 }));
  await slowDisplay(page);
  const lamp = page.locator(".hit-lamp");
  await expect(lamp).toBeInViewport();
  const brightness = () =>
    page.locator("canvas.surface").evaluate((screen: HTMLCanvasElement) => {
      const target = document.querySelector(".hit-lamp");
      const ink = screen.getContext("2d");
      if (!(target && ink)) {
        throw new Error("Missing lamp or composited canvas");
      }
      const box = target.getBoundingClientRect();
      const x = ((box.x + box.width / 2) * screen.width) / screen.clientWidth;
      // Sample the glass below the amber filament, clear of its outline.
      const y =
        ((box.y + box.height * 0.87) * screen.height) / screen.clientHeight;
      const patch = ink.getImageData(x - 2, y - 2, 4, 4).data;
      let light = 0;
      for (let i = 0; i < patch.length; i += 4) {
        light += (patch[i] ?? 0) + (patch[i + 1] ?? 0) + (patch[i + 2] ?? 0);
      }
      return light / 16;
    });
  const bulb = page.locator(".p-bulb");
  await expect(bulb).toHaveCSS("opacity", "1");
  const lit = await brightness();
  await lamp.tap();
  await expect(bulb).toHaveCSS("opacity", "0");
  await expect.poll(brightness).toBeLessThan(lit - 75);
  const dark = await brightness();
  await lamp.tap();
  await expect(bulb).toHaveCSS("opacity", "1");
  await expect.poll(brightness).toBeGreaterThan(dark + 75);
});

test("keeps the same display density during slow zoom and drag", async ({
  page,
}) => {
  await slowDisplay(page);
  const surface = page.locator("canvas.surface");
  const track = await surface.evaluateHandle((screen: HTMLCanvasElement) => {
    const lens = document.querySelector(".lens");
    const ink = screen.getContext("2d");
    const world = document.querySelector(".world");
    if (!(lens && ink && world)) {
      throw new Error("Missing studio surface");
    }
    const center = world.getBoundingClientRect().width / 2;
    const half = screen.clientWidth / 2;
    const grid = screen.width / screen.clientWidth;
    const style = getComputedStyle(lens);
    const metrics = {
      grid,
      resizes: 0,
      drift: 0,
      offset: 0,
      updates: 0,
      zoom: 1,
    };
    const observer = new MutationObserver((list) => {
      metrics.resizes += list.length;
    });
    observer.observe(screen, {
      attributes: true,
      attributeFilter: ["width", "height"],
    });
    let frame = 0;
    const sample = () => {
      const m = new DOMMatrixReadOnly(style.transform);
      const frameView = ink.getTransform();
      metrics.drift = Math.max(
        metrics.drift,
        Math.abs(frameView.a / m.a - grid)
      );
      // A sharp frame must also follow the finger, including when zoom
      // is constant. Compare the projected world center in CSS pixels.
      const x = (frameView.e + center * frameView.a) / grid;
      metrics.offset = Math.max(metrics.offset, Math.abs(x - half - m.e));
      if (metrics.zoom !== m.a) {
        metrics.updates += 1;
      }
      metrics.zoom = m.a;
      frame = requestAnimationFrame(sample);
    };
    frame = requestAnimationFrame(sample);
    return {
      metrics,
      stop() {
        cancelAnimationFrame(frame);
        observer.disconnect();
        return metrics;
      },
    };
  });
  await page.keyboard.type("====");
  await expect
    .poll(() => track.evaluate((record) => record.metrics.zoom))
    .toBeCloseTo(1.3 ** 4, 2);
  await page.mouse.move(120, 454);
  await page.mouse.down();
  await page.mouse.move(230, 472, { steps: 8 });
  await expect(page.locator(".viewport")).toHaveAttribute("data-drag", "");
  await expect(page.locator(".viewport > canvas:visible")).toHaveCount(1);
  await expect(surface).toBeVisible();
  await page.mouse.up();
  const result = await track.evaluate((record) => record.stop());
  await track.dispose();
  expect(result.updates).toBeGreaterThan(5);
  expect(result.grid).toBeGreaterThan(2);
  expect(result.drift).toBeLessThan(0.001);
  expect(result.offset).toBeLessThan(0.1);
  expect(result.resizes).toBe(0);
  await expect(page).toHaveURL("/");
});

test("keeps the original wall texture through native viewport changes", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 2 });
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    let passes = 0;
    Object.defineProperty(CanvasRenderingContext2D.prototype, "drawImage", {
      value(
        this: CanvasRenderingContext2D,
        source: CanvasImageSource,
        ...args: number[]
      ) {
        Reflect.apply(draw, this, [source, ...args]);
        if (
          source instanceof HTMLImageElement &&
          source.src.includes("/room-")
        ) {
          passes += 1;
          document.documentElement.dataset.wallPaints = String(passes);
        }
      },
    });
  });
  await page.goto("/");
  const screen = page.locator("[data-raster] canvas.surface");
  await expect(screen).toBeVisible();
  const fit = async (width: number, height: number) => {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        screen.evaluate((node: HTMLCanvasElement) => node.width / node.height)
      )
      .toBeCloseTo(width / height, 2);
    await expect(page.locator("html")).toHaveAttribute("data-wall-paints", "1");
  };
  await fit(320, 568);
  await fit(844, 390);
  await fit(390, 844);
  await page.locator(".hit-head").click();
  await expect(page.locator(".p-features")).not.toHaveCSS(
    "background-position-y",
    "0%"
  );
});

test("reuses the decoded vectors and repaints a sharper shelf after a phone zoom", async ({
  page,
}) => {
  const transfers: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "image") {
      transfers.push(request.url());
    }
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 2 });
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    Object.defineProperty(CanvasRenderingContext2D.prototype, "drawImage", {
      value(
        this: CanvasRenderingContext2D,
        source: CanvasImageSource,
        ...args: number[]
      ) {
        Reflect.apply(draw, this, [source, ...args]);
        if (
          source instanceof HTMLImageElement &&
          source.src.includes("/bookcase-")
        ) {
          // The nine-argument draw takes its source width from the original
          // document. Compare pixels per world unit instead of file size.
          const scale = this.canvas.width / (args[2] ?? source.naturalWidth);
          document.documentElement.dataset.shelfScale = String(scale);
        }
      },
    });
  });
  await page.goto("/");
  await expect(page.locator(".viewport[data-raster]")).toBeAttached();
  const first = transfers.slice();
  expect(
    first.some((url) => url.includes("/bookcase-") && vector.test(url))
  ).toBe(true);
  await visitShelf(page);
  await expect(page.locator(".p-spines")).toBeInViewport();
  await expect
    .poll(async () =>
      Number(await page.locator("html").getAttribute("data-shelf-scale"))
    )
    .toBeGreaterThan(1.5);
  expect(transfers).toEqual(first);
});
