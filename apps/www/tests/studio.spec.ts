import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const startsWithMove = /^M/u;
const roomPoster = /\/assets\/(?:studio|horizon)-[\w-]+\.(?:webp|avif)$/u;
const portrait = /\/assets\/portrait-[\w-]+\.(?:svg|webp)$/u;
const room = (page: Page) => page.locator(".viewport[data-developed]");
const navigation = (page: Page) =>
  page.getByRole("navigation", { name: "Portfolio" });
const zoom = (page: Page) =>
  page
    .locator(".lens")
    .evaluate(
      (node) => new DOMMatrixReadOnly(getComputedStyle(node).transform).a
    );
const view = (page: Page) => page.locator("main");

async function enter(page: Page) {
  await page.goto("/");
  await expect(room(page)).toBeAttached();
}

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test("keeps the original scene through navigation, history and a second interaction", async ({
  page,
}) => {
  await enter(page);
  const lens = await page.locator(".lens").elementHandle();
  await navigation(page).getByRole("link", { name: "Story" }).click();
  await expect(page).toHaveURL("/story");
  await expect(page.locator(".photo")).toHaveCount(9);
  await expect.poll(() => zoom(page)).toBeGreaterThan(2);
  await page.getByRole("button", { name: "2024–26, StrategyBridgeAI" }).click();
  await expect(
    page.getByRole("heading", { name: "StrategyBridgeAI" })
  ).toBeVisible();
  await page.getByRole("link", { name: "See the project" }).click();
  await expect(page).toHaveURL("/work/strategy-console");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://nabilfatih.com/work/strategy-console"
  );
  await page.goBack();
  await expect(view(page)).toHaveAttribute("data-page", "Story");
  await expect(page.locator(".memory.current h2")).toHaveText(
    "StrategyBridgeAI"
  );
  await page.keyboard.press("Escape");
  await expect(page.locator(".reading")).toHaveCount(0);
  expect(await lens?.evaluate((node) => node.isConnected)).toBe(true);
  await expect(room(page)).toBeAttached();
  await page.keyboard.press("PageDown");
  await expect.poll(() => zoom(page)).toBeGreaterThan(1.48);
  await page.keyboard.press("Home");
  await expect.poll(() => zoom(page)).toBeCloseTo(1, 2);
  await page.locator(".hit-cat").click();
  await expect(page.locator(".hit-cat")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(page.locator(".p-catAwake")).toHaveCSS("opacity", "1");
});

test("loads the layered room only on the first visit to the studio", async ({
  page,
}) => {
  const portraits: string[] = [];
  const posters: string[] = [];
  page.on("request", (request) => {
    if (roomPoster.test(request.url())) {
      posters.push(request.url());
    }
    if (portrait.test(request.url())) {
      portraits.push(request.url());
    }
  });
  await page.goto("/story");
  await expect(page.locator(".string path").last()).toHaveAttribute(
    "d",
    startsWithMove
  );
  await expect(page.locator(".memory.current h2")).toHaveText("Sukabumi");
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.locator(".pin")).toHaveCount(9);
  const album = await page
    .locator(".snapshot image")
    .evaluateAll((prints) => prints.map((print) => print.getAttribute("href")));
  expect(album).toHaveLength(9);
  expect(new Set(album).size).toBe(1);
  const gap = await page.locator(".page-Story").evaluate((sheet) => {
    const close = sheet.querySelector(".close-page")?.getBoundingClientRect();
    const card = sheet.querySelectorAll(".photo")[2]?.getBoundingClientRect();
    return close && card ? card.top - close.bottom : -1;
  });
  expect(gap).toBeGreaterThan(0);
  await page.getByRole("button", { name: "2024, Schneider Electric" }).click();
  await expect(page.locator(".memory.current h2")).toHaveText(
    "Schneider Electric"
  );
  await expect(room(page)).toHaveCount(0);
  await expect
    .poll(() =>
      page
        .locator(".backdrop img")
        .evaluate((image: HTMLImageElement) => image.naturalWidth)
    )
    .toBeGreaterThan(0);
  expect(posters).toHaveLength(0);
  expect(portraits).toHaveLength(0);
  await page
    .getByRole("link", { name: "Close and return to the studio" })
    .click();
  await expect(room(page)).toHaveAttribute("data-developed", "compact");
  await expect(page).toHaveURL("/");
  await expect.poll(() => zoom(page)).toBeCloseTo(1, 2);
  expect(portraits).toHaveLength(1);
});

test("queues the nap during image decoding and can reverse it in place", async ({
  page,
}) => {
  let release: (() => void) | undefined;
  const gate = new Promise<void>((ready) => {
    release = ready;
  });
  await page.route(portrait, async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(view(page)).toHaveAttribute("data-lamp", "true");
    await page.locator(".hit-bed").click();
    await expect(page.locator(".wake")).toBeVisible();
    await expect(room(page)).toHaveCount(0);
    await expect(page.locator(".poster-studio")).toHaveCSS("opacity", "1");
  } finally {
    release?.();
  }
  await expect(view(page)).toHaveAttribute("data-walking", "");
  await expect(page.locator(".stride")).toHaveCSS("opacity", "1");
  await page.locator(".wake").click();
  await expect(view(page)).not.toHaveAttribute("data-walking", "", {
    timeout: 9000,
  });
  await expect(page.locator(".stride")).toHaveCSS("opacity", "0");
  await expect(page.locator(".p-tucked")).toHaveCSS("opacity", "0");
  await expect.poll(() => zoom(page)).toBeCloseTo(1, 2);
});

test("preserves the first frame and public routes if a layer cannot be decoded", async ({
  page,
}) => {
  await page.route(portrait, (route) => route.abort());
  await page.goto("/");
  await expect(view(page)).toHaveAttribute("data-static", "");
  await expect(page.locator(".poster-studio")).toHaveCSS("opacity", "1");
  await expect(page.locator(".hit-bed")).toBeHidden();
  await navigation(page).getByRole("link", { name: "Work" }).click();
  await expect(page).toHaveURL("/work");
  await expect(page.locator(".page h1")).toBeVisible();
});

test("keeps the phone shelf in frame and opens the touched spine", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enter(page);
  // The keyboard tour moves from the portrait past the screen and board to the shelf.
  await page.keyboard.press("PageDown");
  await page.keyboard.press("PageDown");
  await page.keyboard.press("PageDown");
  await page.keyboard.press("PageDown");
  const shelf = page.locator(".hit-books");
  await expect(shelf).toBeInViewport({ ratio: 0.99 });
  const rect = await shelf.boundingBox();
  if (!rect) {
    throw new Error("Missing shelf");
  }
  await page.mouse.click(
    rect.x + rect.width * 0.385,
    rect.y + rect.height * 0.5
  );
  await expect(page.locator(".volume h2")).toHaveText("Matahari");
  await page.getByRole("button", { name: "Next book" }).click();
  await expect(page.locator(".volume h2")).toHaveText("Six Easy Pieces");
  await page
    .getByRole("button", { name: "The Cartoon Guide to Physics" })
    .click();
  await expect(page.locator(".volume h2")).toHaveText(
    "The Cartoon Guide to Physics"
  );
  await expect(page.locator(".shelf button[aria-pressed=true]")).toHaveCount(1);
});

test("travels to the bed and wakes without losing the live room", async ({
  page,
}) => {
  await enter(page);
  await page.getByRole("button", { name: "Take a nap" }).click();
  await expect(view(page)).toHaveAttribute("data-walking", "");
  await expect(view(page)).not.toHaveAttribute("data-walking", "", {
    timeout: 9000,
  });
  await expect(view(page)).toHaveAttribute("data-rest", "true");
  await expect(page.locator(".p-tucked")).toHaveCSS("opacity", "1");
  await expect(page.locator(".p-cushion")).toHaveCSS("opacity", "1");
  await expect(page.locator(".stride + .p-bed")).toHaveCount(1);
  await expect(page.locator(".p-cans")).toHaveCSS("opacity", "1");
  await expect(page.locator(".rig")).toHaveCSS("isolation", "isolate");
  await expect(page.locator(".p-foliage")).toHaveCSS("z-index", "1");
  await page.getByRole("button", { name: "Wake up", exact: true }).click();
  await expect(page.locator(".p-tucked")).toHaveCSS("opacity", "0");
  await expect.poll(() => zoom(page), { timeout: 9000 }).toBeCloseTo(1, 2);
  await expect(page.locator(".hit-head")).toBeVisible();
  await expect(page.locator(".p-cans")).toHaveCSS("opacity", "1");
});

test("room actions run once, even when the action opens a panel or hides the controls", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enter(page);
  const panel = page.getByRole("dialog", { name: "Time and weather" });
  const openAndDismiss = async (entry: string) => {
    await page.locator(entry).click();
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  };
  await openAndDismiss(".hit-clock");
  await openAndDismiss(".hit-window");
  await openAndDismiss(".clock-toggle");
  await page.locator(".explore").click();
  await page.getByRole("button", { name: "Weather", exact: true }).click();
  await expect(panel).toBeVisible();
  await expect(page.locator(".guide")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.locator(".hit-camera").click();
  await expect(navigation(page)).toBeHidden();
  await page.mouse.click(690, 450);
  await expect(navigation(page)).toBeVisible();
  await expect(page).toHaveURL("/");
});

test("switches directly between the guide and the clock with a single tap", async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 846 });
  await enter(page);
  const clock = page.locator(".clock-toggle");
  const guide = page.locator(".explore");
  const dialog = page.getByRole("dialog");
  await guide.click();
  await expect(dialog).toHaveAccessibleName("Explore the studio");
  await clock.click();
  await expect(dialog).toHaveAccessibleName("Time and weather");
  await expect(page.locator("#time")).toBeFocused();
  await guide.click();
  await expect(dialog).toHaveAccessibleName("Explore the studio");
  await expect(page.locator(".guide button").first()).toBeFocused();
  await expect(page.locator(".float")).toHaveCount(1);
});

test("starts audio on the first mic gesture and suspends the same context on mute", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let latest: AudioContext | undefined;
    window.AudioContext = class extends AudioContext {
      override createOscillator() {
        const node = super.createOscillator();
        const value =
          Number(document.documentElement.dataset.voices ?? "0") + 1;
        document.documentElement.dataset.voices = String(value);
        return node;
      }

      constructor(options?: AudioContextOptions) {
        super(options);
        latest = this;
        const report = () => {
          if (this !== latest) {
            return;
          }
          document.documentElement.dataset.sound = this.state;
          document.documentElement.dataset.output =
            "sinkId" in this && typeof this.sinkId === "object"
              ? "silent"
              : "default";
        };
        report();
        this.addEventListener("statechange", report);
        this.addEventListener("sinkchange", report);
      }
    };
  });
  await enter(page);
  const html = page.locator("html");
  await expect(html).not.toHaveAttribute("data-sound", "running");
  await page.locator(".hit-mic").click();
  await expect(html).toHaveAttribute("data-sound", "running");
  await expect(html).toHaveAttribute("data-output", "default");
  await expect
    .poll(async () => Number(await html.getAttribute("data-voices")))
    .toBeGreaterThan(12);
  await navigation(page).getByRole("link", { name: "Story" }).click();
  const mute = navigation(page).getByRole("button", { name: "Mute music" });
  await expect(mute).toBeVisible();
  await mute.click();
  await expect(html).toHaveAttribute("data-sound", "suspended");
  await expect(mute).not.toBeAttached();
  await page.locator(".close-page").click();
  await expect(page.locator("[data-audio]")).toHaveAttribute(
    "aria-pressed",
    "false"
  );
});

async function interruptOutput(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(AudioContext.prototype, "setSinkId", {
      value: () =>
        new Promise<void>((_, reject) => {
          window.addEventListener(
            "disconnect-output",
            () =>
              reject(new DOMException("Device unavailable", "NotFoundError")),
            { once: true }
          );
        }),
    });
    let count = 0;
    window.AudioContext = new Proxy(AudioContext, {
      construct(target, [options]) {
        const audio = new target();
        const silent = options && "sinkId" in options;
        const data = document.documentElement.dataset;
        count += 1;
        data.contexts = String(count);
        data.mode = silent ? "silent" : "direct";
        Object.defineProperty(audio, "sinkId", {
          value: silent ? { type: "none" } : "",
        });
        if (silent) {
          // Check the native close promise and the final state. A queued
          // statechange can outlive the context the app just released.
          const close = audio.close.bind(audio);
          audio.close = async () => {
            await close();
            data.disconnected = String(audio.state === "closed");
          };
        } else {
          const report = () => {
            data.direct = audio.state;
          };
          report();
          audio.addEventListener("statechange", report);
        }
        return audio;
      },
    });
  });
  await enter(page);
  await page.locator("[data-audio]").click();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "silent");
  return () =>
    page.evaluate(() => window.dispatchEvent(new Event("disconnect-output")));
}

test("recovers default audio from the original gesture when routing fails", async ({
  page,
}) => {
  const disconnect = await interruptOutput(page);
  await disconnect();
  const audio = page.locator("[data-audio]");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-direct", "running");
  await expect(html).toHaveAttribute("data-contexts", "2");
  await expect(html).toHaveAttribute("data-disconnected", "true");
  await expect(audio).toHaveAttribute("aria-pressed", "true");
  await audio.click();
  await expect(html).toHaveAttribute("data-direct", "suspended");
});

test("a late routing failure never restarts muted music", async ({ page }) => {
  const disconnect = await interruptOutput(page);
  const audio = page.locator("[data-audio]");
  await audio.click();
  await expect(audio).toHaveAttribute("aria-pressed", "false");
  await disconnect();
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-disconnected", "true");
  await expect(html).toHaveAttribute("data-contexts", "1");
  await expect(audio).toHaveAttribute("aria-pressed", "false");
  await audio.click();
  await expect(html).toHaveAttribute("data-direct", "running");
  await expect(html).toHaveAttribute("data-contexts", "2");
});

test("blocked audio leaves the room muted and the action available", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", { value: undefined });
  });
  await enter(page);
  const audio = page.locator("[data-audio]");
  await audio.click();
  await expect(page.locator(".status")).toHaveText(
    "Sound is unavailable in this browser"
  );
  await expect(audio).toHaveAttribute("aria-pressed", "false");
});

test("follows device time and regional weather without overriding a visitor's manual sky", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: "2026-12-24T17:03:09Z" });
  await page.route("**/api/weather", (route) =>
    route.fulfill({
      json: {
        weather: "Rain",
        wind: 23,
        south: true,
        daylight: 784,
        noon: 724,
      },
    })
  );
  await enter(page);
  await expect(view(page)).toHaveAttribute("data-weather", "Rain");
  const current = () =>
    page.evaluate(() =>
      new Intl.DateTimeFormat("en-GB", {
        hourCycle: "h23",
        hour: "2-digit",
        minute: "2-digit",
      }).format()
    );
  const clock = page.locator(".clock-toggle span");
  await expect(clock).toHaveText(await current());
  await expect(view(page)).toHaveAttribute("data-season", "Summer");
  await page.locator(".clock-toggle").click();
  await expect(page.locator(".local-info a")).toHaveText(
    "Weather by MET Norway"
  );
  await page.getByRole("button", { name: "Dusk", exact: true }).click();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await page.clock.fastForward(125_000);
  await expect(clock).toHaveText("17:30");
  await expect(view(page)).toHaveAttribute("data-weather", "Clear");
  await page
    .getByRole("button", { name: "Use local time", exact: true })
    .click();
  await expect(clock).toHaveText(await current());
  await expect(view(page)).toHaveAttribute("data-weather", "Rain");
});

test("an arriving forecast cannot flip the season a visitor already chose", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.route("**/api/weather", async (route) => {
    await expect(button("Spring")).toHaveAttribute("aria-pressed", "true");
    await route.fulfill({
      json: {
        weather: "Rain",
        wind: 18,
        south: true,
        daylight: 761,
        noon: 735,
      },
    });
  });
  await page.clock.install({ time: "2026-12-24T11:16:07Z" });
  await enter(page);
  await page.locator(".clock-toggle").click();
  const reply = page.waitForResponse("**/api/weather");
  await button("Spring").click();
  const response = await reply;
  await response.finished();
  await button("Dawn").click();
  await expect(button("Spring")).toHaveAttribute("aria-pressed", "true");
  await expect(view(page)).toHaveAttribute("data-season", "Spring");
  await button("Use local time").click();
  await expect(view(page)).toHaveAttribute("data-season", "Summer");
  await expect(view(page)).toHaveAttribute("data-weather", "Rain");
});

test("clock, day, season, lighting and motion controls agree", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.locator(".clock-toggle").click();
  const before = await page.locator("#time").inputValue();
  await button("Night").click();
  await expect(page.locator(".time-panel output")).toHaveText("21:30");
  await expect(view(page)).toHaveAttribute("data-night", "true");
  await expect(page.locator(".hour")).toHaveAttribute(
    "transform",
    "rotate(645 50 50)"
  );
  await button("Lamp").click();
  await expect(page.locator(".p-bulb")).toHaveCSS("opacity", "0");
  const changeWeather = async (name: string) => {
    await button(name).click();
    await expect(view(page)).toHaveAttribute("data-weather", name);
  };
  await changeWeather("Clouds");
  await changeWeather("Rain");
  await changeWeather("Storm");
  await changeWeather("Snow");
  await changeWeather("Clear");
  await page.locator('input[type="date"]').fill("2028-01-31");
  await button("Spring").click();
  await expect(page.locator('input[type="date"]')).toHaveValue("2028-04-30");
  await expect(view(page)).toHaveAttribute("data-season", "Spring");
  await button("Noon").click();
  await expect(page.locator(".midday")).toHaveCSS("opacity", "1");
  await button("Reset time and weather").click();
  await expect(page.locator(".local-switch")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  const after = await page.locator("#time").inputValue();
  expect([Number(before), (Number(before) + 1) % 1440]).toContain(
    Number(after)
  );
  await page.keyboard.press("Escape");
  await expect(page.locator(".clock-toggle")).toBeFocused();
  await button("Pause motion").click();
  await expect(view(page)).toHaveAttribute("data-still", "");
  await button("Resume motion").click();
  await expect(view(page)).not.toHaveAttribute("data-still", "");
});

test("dragging a link pans the room without following it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page);
  const anchor = page.locator(".hit-letter .pip");
  const rect = await anchor.boundingBox();
  if (!rect) {
    throw new Error("Missing letter");
  }
  await page.mouse.move(rect.x + 11, rect.y + 11);
  await page.mouse.down();
  await page.mouse.move(72, rect.y + 20, { steps: 10 });
  await page.mouse.up();
  await expect(view(page)).toHaveAttribute("data-moved", "");
  await expect(page).toHaveURL("/");
  await expect(page.locator(".lens")).not.toHaveCSS("transform", "none");
  await page.locator(".explore").click();
  await page
    .getByRole("dialog", { name: "Explore the studio" })
    .getByRole("button", { name: "Hide controls" })
    .click();
  await expect(navigation(page)).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(navigation(page)).toBeVisible();
});

test("provides the first frame and career details without scripting", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: baseURL ?? "http://127.0.0.1:4317",
  });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator(".poster-studio img")).toBeVisible();
    await navigation(page).getByRole("link", { name: "Story" }).click();
    await expect(page.locator(".memory:visible")).toHaveCount(9);
    await page.getByRole("link", { name: "View CV" }).first().click();
    await expect(
      page.getByRole("heading", { name: "Experience" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Education" })
    ).toBeVisible();
  } finally {
    await context.close();
  }
});
