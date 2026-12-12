import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { shapes } from "../src/world/layout.ts";
import { clearDesk, fromBedMs, toBedMs } from "../src/world/pose.ts";

const room = (page: Page) => page.locator(".viewport[data-developed]");

async function enter(page: Page) {
  await page.clock.install({ time: "2026-03-26T06:24:00Z" });
  await page.goto("/");
  await expect(room(page)).toBeAttached();
  await page.clock.pauseAt("2026-03-26T06:25:00Z");
}

const activate = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element: HTMLElement) => element.click());

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test("clears the rear edge of the desk before the wrists pass behind it", async ({
  page,
}) => {
  await enter(page);
  await activate(page, ".hit-bed");
  await page.clock.runFor(Math.round(clearDesk * toBedMs) - 11);
  const arms = page.locator(".sleeves");
  await expect(arms).toHaveCSS("z-index", "6");
  // Probe the ink contour at the fingertips, palms and elbow. The
  // transparent corners of a rotated texture extend past the actual hand.
  // Markers inherit every live ancestor transformation, including camera zoom.
  const clearance = () =>
    page.evaluate(
      (boxes) => {
        const table = document
          .querySelector(".p-table")
          ?.getBoundingClientRect();
        if (!table) {
          throw new Error("Missing desk");
        }
        const scale = table.width / boxes.table[2];
        const gap = (
          name: "farHand" | "nearHand" | "forearm",
          u: number,
          v: number
        ) => {
          const part = document.querySelector(`.p-${name}`);
          if (!part) {
            throw new Error("Missing arm segment");
          }
          const [left, top, w, h] = boxes[name];
          const marker = document.createElement("i");
          marker.style.cssText = `position:absolute;left:${(100 * (u - left)) / w}%;top:${(100 * (v - top)) / h}%;width:0;height:0`;
          part.append(marker);
          const point = marker.getBoundingClientRect();
          marker.remove();
          const x = (point.left - table.left) / scale + boxes.table[0];
          const y = (point.top - table.top) / scale + boxes.table[1];
          // The desk's rear edge runs from (-268,605) to (1426,733).
          return 605 + (128 * (x + 268)) / 1694 - y;
        };
        return [
          gap("farHand", 580, 736),
          gap("farHand", 598, 750),
          gap("farHand", 617, 754),
          gap("farHand", 641, 755),
          gap("farHand", 668, 758),
          gap("farHand", 702, 751),
          gap("nearHand", 733, 791),
          gap("nearHand", 751, 809),
          gap("nearHand", 769, 827),
          gap("nearHand", 836, 830),
          gap("nearHand", 921, 815),
          gap("forearm", 1095, 826),
          gap("forearm", 1144, 817),
        ];
      },
      {
        table: shapes.table,
        farHand: shapes.farHand,
        nearHand: shapes.nearHand,
        forearm: shapes.forearm,
      }
    );
  const first = await clearance();
  await page.clock.runFor(32);
  await expect(arms).toHaveCSS("z-index", "2");
  const second = await clearance();
  expect(Math.min(...first, ...second)).toBeGreaterThan(0);
  await page.clock.runFor(toBedMs);
  await activate(page, ".wake");
  await page.clock.runFor(Math.round((1 - clearDesk) * fromBedMs) - 13);
  await expect(arms).toHaveCSS("z-index", "2");
  const third = await clearance();
  await page.clock.runFor(32);
  await expect(arms).toHaveCSS("z-index", "6");
  expect(Math.min(...third, ...(await clearance()))).toBeGreaterThan(0);
});

test("pauses the walk and the camera together without skipping to the pillow", async ({
  page,
}) => {
  await enter(page);
  const position = () =>
    page.evaluate(() => {
      const read = (selector: string) =>
        document.querySelector<HTMLElement>(selector)?.style.transform;
      return [read(".actor"), read(".lens")];
    });
  await activate(page, ".hit-bed");
  await page.clock.runFor(1312);
  const walking = await position();
  await activate(page, '[aria-label="Pause motion"]');
  await page.clock.runFor(800);
  expect(await position()).toEqual(walking);
  await expect(page.locator("main")).toHaveAttribute("data-walking", "");
  await activate(page, '[aria-label="Resume motion"]');
  await page.clock.runFor(160);
  expect(await position()).not.toEqual(walking);
  await expect(page.locator("main")).toHaveAttribute("data-walking", "");
  await page.clock.runFor(toBedMs - 1312);
  await expect(page.locator("main")).not.toHaveAttribute("data-walking", "");
  await expect(page.locator(".p-tucked")).toHaveCSS("opacity", "1");
});

test("keeps the compact surface in step with touch targets and stops drawing on pause", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { get: () => 3 });
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 4 });
  });
  await enter(page);
  await expect(room(page)).toHaveAttribute("data-raster", "");
  const sample = () =>
    page.locator("canvas.surface").evaluate((screen: HTMLCanvasElement) => {
      const context = screen.getContext("2d");
      if (!context) {
        throw new Error("Missing compositor");
      }
      const { data } = context.getImageData(0, 0, screen.width, screen.height);
      let color = 0;
      for (let i = 0; i < data.length; i += 320) {
        color += data[i] ?? 0;
      }
      return color;
    });
  const atDesk = await sample();
  expect(atDesk).toBeGreaterThan(100_000);
  await activate(page, ".hit-bed");
  await page.clock.runFor(toBedMs + 100);
  await expect(page.locator("main")).not.toHaveAttribute("data-walking", "");
  await expect(page.locator(".hit-bed")).toBeInViewport();
  const atBed = await sample();
  expect(Math.abs(atDesk - atBed)).toBeGreaterThan(1500);
  await activate(page, '[aria-label="Pause motion"]');
  await page.clock.runFor(900);
  const paused = await sample();
  await page.clock.runFor(600);
  expect(await sample()).toBe(paused);
  await activate(page, ".wake");
  await page.clock.runFor(64);
  expect(await sample()).not.toBe(paused);
  await expect(page.locator(".hit-head")).toBeInViewport();
});

test("combines a slow compositor without losing full-size art or touch controls", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { get: () => 8 });
    const frame = window.requestAnimationFrame.bind(window);
    // Keep callbacks in order and emulate a software renderer missing frames.
    window.requestAnimationFrame = (tick) => frame((time) => tick(time * 8));
  });
  await page.goto("/");
  const stage = room(page);
  await expect(stage).toHaveAttribute("data-developed", "full");
  await expect(stage).toHaveAttribute("data-raster", "");
  await expect(page.locator("canvas.surface")).toBeVisible();
  await page.locator(".hit-cat").click();
  await expect(page.locator(".hit-cat")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await page.locator(".hit-board").click();
  await expect(page).toHaveURL("/story");
  await page.locator(".close-page").click();
  await expect(stage).toHaveAttribute("data-raster", "");
  await expect(page).toHaveURL("/");
});

test("shows the visitor’s clock and lighting even while the application script is offline", async ({
  page,
}) => {
  await page.clock.setFixedTime("2026-08-03T20:12:00Z");
  await page.route("**/assets/index-*.js", (route) => route.abort());
  await page.goto("/");
  const values = await page.evaluate(() => {
    const clock = document.querySelector(".clock-toggle span");
    if (!clock) {
      throw new Error("Clock missing");
    }
    const hour = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
    }).format();
    return {
      hour: Number(hour),
      time: getComputedStyle(clock, "::before").content,
      expected: new Intl.DateTimeFormat("en-GB", {
        hourCycle: "h23",
        hour: "2-digit",
        minute: "2-digit",
      }).format(),
      light: document.documentElement.dataset.light,
    };
  });
  expect(values.time).toContain(values.expected);
  if (values.hour <= 4 || values.hour > 18) {
    expect(values.light).toBe("night");
  }
  if (values.hour >= 8 && values.hour < 16) {
    expect(values.light).toBe("day");
  }
  await expect(page.locator(".first-frame")).toBeVisible();
  await expect(page.locator(".first-dial")).toBeVisible();
  await expect(page.locator(".poster-studio img")).toBeVisible();
});

test("keeps the boat tappable while sailing, paused and reversing", async ({
  page,
}) => {
  await page.goto("/");
  await expect(room(page)).toBeAttached();
  const boat = page.locator(".p-skiff");
  const x = () =>
    boat.evaluate((element) => element.getBoundingClientRect().left);
  const docked = await x();
  await activate(page, ".hit-ship");
  await expect.poll(x).toBeGreaterThan(docked + 34);
  await activate(page, '[aria-label="Pause motion"]');
  const trip = await boat.evaluateHandle((element) => {
    const animation = element
      .getAnimations()
      .find((motion) => motion.id === "feedback");
    if (!animation) {
      throw new Error("Missing sailing animation");
    }
    return animation;
  });
  await expect
    .poll(() => trip.evaluate((motion) => motion.playState))
    .toBe("paused");
  // The pending pause resolves on the browser's next animation sample.
  await trip.evaluate(async (motion) => {
    await motion.ready;
  });
  const paused = await x();
  await boat.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      })
  );
  expect(await x()).toBeCloseTo(paused, 1);
  await activate(page, '[aria-label="Resume motion"]');
  await expect
    .poll(() => trip.evaluate((motion) => motion.playState))
    .toBe("running");
  const anchored = await boat.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    const target = document
      .elementFromPoint(cx, cy)
      ?.closest<HTMLElement>(".hit-ship");
    if (!target) {
      return false;
    }
    const box = target.getBoundingClientRect();
    target.click();
    return (
      Math.hypot(cx - box.x - box.width / 2, cy - box.y - box.height / 2) < 4
    );
  });
  expect(anchored).toBe(true);
  await expect
    .poll(() => trip.evaluate((motion) => motion.playbackRate))
    .toBeLessThan(0);
  await expect.poll(x).toBeLessThan(docked + 5);
  await trip.dispose();
});

test("reopens a closing control in place and releases it after the last dismissal", async ({
  page,
}) => {
  await page.goto("/");
  await expect(room(page)).toBeAttached();
  const exercise = async (selector: string) => {
    await activate(page, selector);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const panel = await dialog.elementHandle();
    const halfway = await panel.evaluate(async (node, opener) => {
      const toggle = document.querySelector<HTMLElement>(opener);
      if (!toggle) {
        throw new Error("Missing dialog toggle");
      }
      await Promise.all(node.getAnimations().map((effect) => effect.finished));
      // Interrupt at a known fraction of the actual CSS transition. On a
      // software compositor two consecutive frames can span the whole exit.
      const closing = new Promise<void>((resolve) => {
        const observer = new MutationObserver(() => {
          observer.disconnect();
          resolve();
        });
        observer.observe(node, {
          attributes: true,
          attributeFilter: ["inert"],
        });
      });
      toggle.click();
      await closing;
      for (const effect of node.getAnimations()) {
        effect.pause();
        effect.currentTime = Number(effect.effect?.getTiming().duration) / 2;
      }
      const opacity = Number(getComputedStyle(node).opacity);
      toggle.click();
      return opacity;
    }, selector);
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(1);
    await expect(dialog).toHaveCSS("opacity", "1");
    expect(await panel.evaluate((node) => node.isConnected)).toBe(true);
    await panel.dispose();
    await expect(dialog).toHaveCount(1);
    await activate(page, selector);
    await expect(page.locator(".float")).toHaveCount(0);
    await expect(page.locator(selector)).toBeFocused();
  };
  await exercise(".clock-toggle");
  await exercise(".explore");
});

test("handles a second route while a previous panel is sliding away", async ({
  page,
}) => {
  await page.goto("/");
  await expect(room(page)).toBeAttached();
  const visit = async (name: string) => {
    await activate(page, `.main-nav a[href="/${name}"]`);
    await expect(page).toHaveURL(`/${name}`);
    await expect(page.locator(".reading")).toHaveCount(1);
    await activate(page, ".close-page");
    await expect(page).toHaveURL("/");
  };
  await visit("story");
  await visit("work");
  await visit("contact");
  await visit("story");
  await expect(page.locator(".reading")).toHaveCount(0);
  await expect(room(page)).not.toHaveAttribute("inert", "");
});
