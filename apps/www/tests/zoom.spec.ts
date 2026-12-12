import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const originalPortrait = /portrait-.*\.svg/u;
const anchor = { x: 1137, y: 680 };
const width = 1512;
const height = 934;

async function start(page: Page) {
  await page.clock.install({ time: "2026-03-26T06:24:00Z" });
  await page.goto("/");
  await expect(page.locator(".viewport[data-developed]")).toBeAttached();
  await page.clock.pauseAt("2026-03-26T06:25:00Z");
}

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test("keeps a wheel zoom anchored through repeated changes of direction", async ({
  page,
}) => {
  await page.setViewportSize({ width, height });
  await start(page);
  const scene = page.locator(".viewport");
  const record = await page.evaluateHandle(({ x, y }) => {
    const lens = document.querySelector(".lens");
    if (!lens) {
      throw new Error("Missing lens");
    }
    const style = getComputedStyle(lens);
    const a = x - innerWidth / 2;
    const b = y - innerHeight / 2;
    const metrics = { max: 1, drift: 0, zoom: 1 };
    const deadline = performance.now() + 3900;
    function sample() {
      const m = new DOMMatrixReadOnly(style.transform);
      metrics.drift = Math.max(
        metrics.drift,
        Math.hypot((m.a - 1) * a + m.e, (m.d - 1) * b + m.f)
      );
      metrics.max = Math.max(metrics.max, m.a);
      metrics.zoom = m.a;
      if (performance.now() < deadline) {
        requestAnimationFrame(sample);
      }
    }
    sample();
    return metrics;
  }, anchor);
  const wheel = (deltaY: number) =>
    scene.dispatchEvent("wheel", {
      ctrlKey: true,
      clientX: anchor.x,
      clientY: anchor.y,
      deltaY,
    });
  await wheel(-100);
  await page.clock.runFor(720);
  const first = await record.jsonValue();
  expect(first.zoom).toBeGreaterThan(1.1);
  expect(first.zoom).toBeLessThan(1.22);
  await wheel(100);
  await page.clock.runFor(720);
  await scene.evaluate((element, { x, y }) => {
    let count = 0;
    function reverse() {
      element.dispatchEvent(
        new WheelEvent("wheel", {
          clientX: x,
          clientY: y,
          ctrlKey: true,
          deltaY: count % 12 < 6 ? -5 : 5,
          bubbles: true,
          cancelable: true,
        })
      );
      count += 1;
      if (count < 72) {
        requestAnimationFrame(reverse);
      }
    }
    reverse();
  }, anchor);
  await page.clock.runFor(2300);
  const last = await record.jsonValue();
  expect(last.drift).toBeLessThan(0.75);
  expect(last.max).toBeLessThan(1.24);
  expect(last.zoom).toBeCloseTo(1, 3);
  await record.dispose();
});

test("waits for pointer movement before showing hover hints again", async ({
  page,
}) => {
  await start(page);
  const scene = page.locator(".viewport");
  const prompt = page.locator(".explore .roaming");
  const box = await page.locator(".hit-head").boundingBox();
  if (!box) {
    throw new Error("Missing portrait target");
  }
  const clientX = Math.round(box.x + box.width / 2);
  const clientY = Math.round(box.y + box.height / 2);
  await page.mouse.move(clientX, clientY);
  await expect(scene).toHaveAttribute("data-pointing", "");
  await expect(prompt).toBeHidden();
  const zoom = async (deltaY: number) => {
    await scene.dispatchEvent("wheel", {
      ctrlKey: true,
      clientX,
      clientY,
      deltaY,
    });
    await page.clock.runFor(720);
    await expect(scene).not.toHaveAttribute("data-pointing", "");
    await expect(prompt).toBeVisible();
  };
  await zoom(-100);
  await zoom(100);
  await page.mouse.move(clientX + 8, clientY);
  await expect(scene).toHaveAttribute("data-pointing", "");
});

test("keeps a complete compact picture across repeated pinch gestures", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 2 });
  });
  await start(page);
  const viewport = page.locator(".viewport");
  await expect(viewport).toHaveAttribute("data-raster", "");
  const run = await viewport.evaluateHandle((stage) => {
    const screen = stage.querySelector<HTMLCanvasElement>("canvas.surface");
    const lens = stage.querySelector<HTMLElement>(".lens");
    if (!(screen && lens)) {
      throw new Error("No display");
    }
    const result = {
      frames: 0,
      blank: 0,
      resizes: 0,
      peak: 1,
      last: 1,
      offset: 0,
    };
    const observer = new MutationObserver((list) => {
      result.resizes += list.length;
    });
    observer.observe(screen, {
      attributes: true,
      attributeFilter: ["width", "height"],
    });
    const gesture = (name: string, scale: number) => {
      const event = new MouseEvent(name, {
        bubbles: true,
        cancelable: true,
        clientX: 195,
        clientY: 336,
      });
      Object.defineProperty(event, "scale", { value: scale });
      stage.dispatchEvent(event);
    };
    const step = () => {
      const frame = result.frames;
      const progress = frame % 16;
      const scale = 1 + 2.3 * Math.sin((Math.PI * progress) / 15) ** 2;
      if (!progress) {
        gesture("gesturestart", 1);
      }
      gesture("gesturechange", scale);
      if (progress === 15) {
        gesture("gestureend", 1);
      }
      result.frames += 1;
      if (frame < 47) {
        requestAnimationFrame(step);
      }
      const m = new DOMMatrixReadOnly(getComputedStyle(lens).transform);
      result.peak = Math.max(result.peak, m.a);
      result.last = m.a;
      result.offset = Math.max(
        result.offset,
        Math.abs((m.a - 1) * (336 - 422) + m.f)
      );
      const visible =
        stage.querySelector<HTMLCanvasElement>(".transit[data-visible]") ??
        screen;
      const ink = visible.getContext("2d");
      if (!ink) {
        throw new Error("No paint");
      }
      const samples = ink.getImageData(
        visible.width / 2 - 2,
        (visible.height * 336) / 844 - 2,
        5,
        5
      ).data;
      if (!samples.some((channel, i) => i % 4 !== 3 && channel > 32)) {
        result.blank += 1;
      }
    };
    requestAnimationFrame(step);
    return result;
  });
  await page.clock.runFor(1700);
  const result = await run.jsonValue();
  expect(result.frames).toBe(48);
  expect(result.peak).toBeGreaterThan(3.2);
  expect(result.last).toBeCloseTo(1, 3);
  expect(result.offset).toBeLessThan(0.5);
  expect(result.blank).toBe(0);
  expect(result.resizes).toBe(0);
  await run.dispose();
});

test("restores the original room in place if the display context is lost", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 2 });
  });
  await start(page);
  const viewport = page.locator(".viewport");
  await expect(viewport).toHaveAttribute("data-raster", "");
  await page.keyboard.press("=");
  await page.clock.runFor(760);
  const view = page.locator(".lens");
  const existing = await view.getAttribute("style");
  await viewport.locator("canvas.surface").dispatchEvent("contextlost");
  await expect(viewport).not.toHaveAttribute("data-raster", "");
  await expect(page.locator(".p-portrait")).toHaveCSS(
    "background-image",
    originalPortrait
  );
  expect(await view.getAttribute("style")).toBe(existing);
  await page.keyboard.press("Home");
  await page.clock.runFor(760);
  await expect(page.locator(".hit-head")).toBeInViewport();
  await expect(page.locator("main")).not.toHaveAttribute("data-static", "");
});
