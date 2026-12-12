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

test("recovers a sharp close-up after a slow pan without a new gesture", async ({
  page,
}) => {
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
  const screen = page.locator("canvas.surface");
  const measure = () =>
    screen.evaluate((node: HTMLCanvasElement) => node.width / node.clientWidth);
  await expect.poll(measure).toBe(2);
  await page.keyboard.type("====");
  await expect.poll(measure).toBeGreaterThan(2);
  const movement = await screen.evaluate(
    (node: HTMLCanvasElement) =>
      new Promise<number>((resolve) => {
        let frames = 0;
        function pan() {
          if (frames >= 12 || node.width === node.clientWidth) {
            resolve(node.width / node.clientWidth);
            return;
          }
          frames += 1;
          document.dispatchEvent(
            new KeyboardEvent("keydown", { key: "ArrowRight" })
          );
          requestAnimationFrame(pan);
        }
        pan();
      })
  );
  expect(movement).toBe(1);
  await expect.poll(measure).toBeGreaterThan(2);
  await expect(page).toHaveURL("/");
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
