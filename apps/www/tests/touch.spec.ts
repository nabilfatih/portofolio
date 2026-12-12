import type { CDPSession, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  deviceScaleFactor: 2,
});

const touch = (
  session: CDPSession,
  type: "touchStart" | "touchMove" | "touchEnd",
  ...points: [number, number][]
) =>
  session.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: points.map(([x, y], id) => ({
      x,
      y,
      id,
      radiusX: 2,
      radiusY: 2,
      force: 1,
    })),
  });
const camera = (page: Page) =>
  page.locator(".lens").evaluate((node) => {
    const matrix = new DOMMatrix(getComputedStyle(node).transform);
    return { x: matrix.e, y: matrix.f, zoom: matrix.a };
  });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".viewport[data-developed]")).toBeAttached();
});

// Browser-dispatched touches include implicit pointer capture. Dispatching
// a synthetic PointerEvent in JavaScript misses capture transfers.
test("tracks one uninterrupted touch across links and continues coasting on release", async ({
  page,
}) => {
  const session = await page.context().newCDPSession(page);
  await touch(session, "touchStart", [254, 654]);
  await touch(session, "touchMove", [235, 654]);
  await touch(session, "touchMove", [187, 654]);
  await touch(session, "touchMove", [122, 654]);
  await touch(session, "touchMove", [49, 654]);
  await expect.poll(async () => (await camera(page)).x).toBeCloseTo(-205, 0);
  // A pause during the assertion can deliberately stop momentum. Release
  // immediately after the final measured movement, like a real flick.
  await touch(session, "touchMove", [31, 654]);
  await touch(session, "touchEnd");
  await expect.poll(async () => (await camera(page)).x).toBeLessThan(-226);
  await expect(page).toHaveURL("/");
  await expect(page.locator(".viewport")).not.toHaveAttribute("data-drag", "");
});

test("zooms both ways without dropping either finger or opening the target", async ({
  page,
}) => {
  const session = await page.context().newCDPSession(page);
  await touch(session, "touchStart", [145, 422], [245, 422]);
  await touch(session, "touchMove", [130, 422], [260, 422]);
  await touch(session, "touchMove", [110, 422], [280, 422]);
  await touch(session, "touchMove", [45, 422], [345, 422]);
  await expect.poll(async () => (await camera(page)).zoom).toBeCloseTo(3, 2);
  await touch(session, "touchMove", [89, 422], [301, 422]);
  await touch(session, "touchMove", [145, 422], [245, 422]);
  await touch(session, "touchEnd");
  await expect.poll(async () => (await camera(page)).zoom).toBeCloseTo(1, 2);
  await expect(page).toHaveURL("/");
});

test("a swipe after a horizontal drag continues from the released view", async ({
  page,
}) => {
  const session = await page.context().newCDPSession(page);
  await touch(session, "touchStart", [330, 476]);
  await touch(session, "touchMove", [235, 476]);
  await touch(session, "touchMove", [150, 475]);
  await touch(session, "touchEnd");
  await touch(session, "touchStart", [192, 659]);
  const start = await camera(page);
  await touch(session, "touchMove", [192, 641]);
  // Chromium can acknowledge a touch before delivering the pointer move
  // on the next frame. Check continuity only once the swipe has begun.
  await expect
    .poll(async () => (await camera(page)).zoom)
    .toBeGreaterThan(start.zoom);
  const next = await camera(page);
  expect(Math.abs(next.x - start.x)).toBeLessThan(12);
  await touch(session, "touchMove", [193, 471]);
  await touch(session, "touchMove", [193, 259]);
  await expect
    .poll(async () => {
      const end = await camera(page);
      return Math.abs(end.x - start.x) + 360 * Math.abs(end.zoom - start.zoom);
    })
    .toBeGreaterThan(80);
  await touch(session, "touchEnd");
  await expect(page).toHaveURL("/");
});

test("a vertical swipe from the initial framing travels through the room", async ({
  page,
}) => {
  const session = await page.context().newCDPSession(page);
  await touch(session, "touchStart", [193, 661]);
  await touch(session, "touchMove", [195, 520]);
  await touch(session, "touchMove", [197, 410]);
  await touch(session, "touchMove", [194, 260]);
  await expect
    .poll(async () => (await camera(page)).zoom)
    .toBeGreaterThan(1.35);
  await touch(session, "touchEnd");
  await expect(page).toHaveURL("/");
});
