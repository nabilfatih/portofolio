import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import type { Plate } from "../src/world/layout.ts";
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

// Markers inherit every live ancestor transformation. Probe the actual ink,
// not the transparent corners of a rotated rectangular drawing.
function trackInk(
  page: Page,
  reference: "table" | "bed",
  probes: ReadonlyArray<readonly [Plate, number, number]>
) {
  return page.evaluate(
    ({ anchor, points }) => {
      const drawing = (name: string) => {
        const part = document.querySelector(`.p-${name}`);
        if (!part) {
          throw new Error(`Missing drawing: ${name}`);
        }
        return part;
      };
      const bounds = drawing(anchor.name).getBoundingClientRect();
      const scale = bounds.width / anchor.box[2];
      const markers = points.map(({ name, box: [left, top, w, h], u, v }) => {
        const marker = document.createElement("i");
        marker.style.cssText = `position:absolute;left:${(100 * (u - left)) / w}%;top:${(100 * (v - top)) / h}%;width:0;height:0`;
        drawing(name).append(marker);
        return marker;
      });
      const positions = markers.map((marker) => {
        const point = marker.getBoundingClientRect();
        return {
          x: (point.left - bounds.left) / scale + anchor.box[0],
          y: (point.top - bounds.top) / scale + anchor.box[1],
        };
      });
      for (const marker of markers) {
        marker.remove();
      }
      return positions;
    },
    {
      anchor: { name: reference, box: shapes[reference] },
      points: probes.map(([name, u, v]) => ({ name, box: shapes[name], u, v })),
    }
  );
}

test("clears the rear edge of the desk before the wrists pass behind it", async ({
  page,
}) => {
  await enter(page);
  await activate(page, ".hit-bed");
  await page.clock.runFor(Math.round(clearDesk * toBedMs) - 11);
  const arms = page.locator(".sleeves");
  await expect(arms).toHaveCSS("z-index", "6");
  const clearance = async () => {
    const points = await trackInk(page, "table", [
      ["farHand", 595, 744],
      ["farHand", 609, 756],
      ["farHand", 625, 759],
      ["farHand", 644, 760],
      ["farHand", 666, 762],
      ["farHand", 694, 756],
      ["nearHand", 767, 793],
      ["nearHand", 782, 807],
      ["nearHand", 796, 822],
      ["nearHand", 850, 824],
      ["nearHand", 918, 812],
      ["forearm", 1051, 812],
      ["forearm", 1108, 804],
    ]);
    // The rear edge runs from (-268,605) to (1426,733).
    return points.map(({ x, y }) => 605 + (128 * (x + 268)) / 1694 - y);
  };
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

test("draws both heels behind the knees before lifting them onto the bed", async ({
  page,
}) => {
  await enter(page);
  const feet = () =>
    trackInk(page, "bed", [
      ["farCalf", 735, 1420],
      ["farCalf", 853, 1420],
      ["nearCalf", 938, 1418],
      ["nearCalf", 1056, 1418],
    ]);
  const seated = async () => {
    const points = await feet();
    expect(Math.max(...points.map(({ y }) => y))).toBeGreaterThan(835);
    expect(Math.min(...points.map(({ x }) => x))).toBeGreaterThan(1290);
  };
  const tucked = async () => {
    for (const { x, y } of await feet()) {
      expect(x).toBeGreaterThan(1270);
      expect(y).toBeGreaterThan(638);
      expect(y).toBeLessThan(830);
    }
  };
  await activate(page, ".hit-bed");
  await page.clock.runFor(Math.round(toBedMs * 0.75));
  await seated();
  await page.clock.runFor(Math.round(toBedMs * 0.083));
  await tucked();
  await page.clock.runFor(Math.round(toBedMs * 0.19));
  await tucked();
  await activate(page, ".wake");
  await page.clock.runFor(Math.round(fromBedMs * 0.167));
  await tucked();
  await page.clock.runFor(Math.round(fromBedMs * 0.083));
  await seated();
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

test("moves the coast and clock unprompted and freezes both with the scene", async ({
  page,
}) => {
  await page.goto("/");
  await expect(room(page)).toBeAttached();
  const read = () =>
    page.evaluate(() => {
      const ocean = document.querySelector<HTMLCanvasElement>("canvas.ripples");
      const hand = document.querySelector(".dial .second");
      const boat = document.querySelector<HTMLElement>(".p-skiff");
      const leaves = document.querySelector(".p-fan");
      if (!(ocean && hand && boat && leaves)) {
        throw new Error("Missing coast or clock");
      }
      const pixels = ocean
        .getContext("2d")
        ?.getImageData(0, 0, ocean.width, ocean.height).data;
      let light = 0;
      for (let i = 3; pixels && i < pixels.length; i += 68) {
        light += pixels[i] ?? 0;
      }
      return {
        light,
        boat: boat.style.translate,
        hand: getComputedStyle(hand).rotate,
        leaves: getComputedStyle(leaves).transform,
      };
    });
  const start = await read();
  await expect
    .poll(async () => {
      const next = await read();
      return (
        next.boat !== start.boat &&
        next.light !== start.light &&
        next.hand !== start.hand &&
        next.leaves !== start.leaves
      );
    })
    .toBe(true);
  await activate(page, '[aria-label="Pause motion"]');
  await expect(page.locator("main")).toHaveAttribute("data-still", "");
  await page.evaluate(async () => {
    await Promise.all(document.getAnimations().map((motion) => motion.ready));
  });
  const stopped = await read();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const pausedAt = performance.now();
        const update = (now: number) => {
          if (now - pausedAt > 240) {
            resolve();
          } else {
            requestAnimationFrame(update);
          }
        };
        requestAnimationFrame(update);
      })
  );
  expect(await read()).toEqual(stopped);
});

test("reverses a half-complete turn without teleporting the camera or the wrists", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page);
  await activate(page, ".hit-bed");
  await page.clock.runFor(Math.round(toBedMs * 0.467));
  const places = () =>
    page.evaluate(() =>
      [".p-portrait", ".p-nearHand", ".p-farHand", ".p-clock"].map(
        (selector) => {
          const item = document.querySelector(selector);
          if (!item) {
            throw new Error("Missing room landmark");
          }
          const box = item.getBoundingClientRect();
          return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        }
      )
    );
  // CSS breathing keeps running on the compositor while the test clock
  // holds rAF. Verify the rig itself at the instant of interruption.
  const transforms = () =>
    page
      .locator(
        ".lens,.actor,.neck,.sleeves,.near-arm,.far-arm,.elbow,.far-elbow,.p-nearHand,.p-farHand"
      )
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("style")));
  const first = await places();
  const prior = await transforms();
  await activate(page, ".wake");
  expect(await transforms()).toEqual(prior);
  await page.clock.runFor(16);
  const next = await places();
  for (const [index, point] of first.entries()) {
    const current = next[index];
    if (!current) {
      throw new Error("Missing marker after reversal");
    }
    expect(Math.hypot(current.x - point.x, current.y - point.y)).toBeLessThan(
      20
    );
  }
  await page.clock.runFor(465);
  await activate(page, ".hit-bed");
  await page.clock.runFor(toBedMs);
  await expect(page.locator(".p-restHand")).toHaveCSS("opacity", "1");
  await expect(page.locator(".p-features")).toHaveCSS(
    "background-position-y",
    "100%"
  );
  await expect(page.locator(".p-features")).toBeInViewport();
  await expect(page.locator(".p-tucked")).toHaveCSS("opacity", "1");
  await activate(page, ".wake");
  await page.clock.runFor(fromBedMs + 100);
  await expect(page.locator(".p-restHand")).toHaveCSS("opacity", "0");
  await expect(page.locator(".p-tucked")).toHaveCSS("opacity", "0");
  await expect(page.locator(".p-features")).toBeInViewport();
});
