import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { Effect } from "effect";
import { books } from "../src/content/books.ts";

async function assertLabels(page: Page) {
  const snapshot = await page.locator(".library").evaluate((library) => {
    const labels = library.querySelectorAll(
      ".shelf ol span, .shelf small, .volume h2, .volume p"
    );
    const range = document.createRange();
    const clipped: string[] = [];
    for (const label of labels) {
      range.selectNodeContents(label);
      if (
        range.getClientRects().length !== 1 ||
        label.scrollWidth > label.clientWidth + 1
      ) {
        clipped.push(label.textContent ?? "");
      }
    }
    const rect = (selector: string) => {
      const node = library.querySelector(selector);
      if (!node) {
        throw new Error(`Missing book element: ${selector}`);
      }
      return node.getBoundingClientRect();
    };
    const list = rect("ol");
    const active = rect('[aria-pressed="true"]');
    const cover = rect(".volume");
    const rows = [...library.querySelectorAll("li")].map(
      (row) => row.clientHeight
    );
    return {
      clipped,
      rowHeights: new Set(rows).size,
      count: labels.length,
      visible: active.top >= list.top - 1 && active.bottom <= list.bottom + 1,
      separate: cover.right < list.left || cover.bottom < list.top,
      overflow: library.scrollWidth - library.clientWidth,
    };
  });
  expect(snapshot.clipped).toEqual([]);
  expect(snapshot.rowHeights).toBe(1);
  expect(snapshot.count).toBe(books.length * 2 + 2);
  expect(snapshot.visible).toBe(true);
  expect(snapshot.separate).toBe(true);
  expect(snapshot.overflow).toBeLessThanOrEqual(1);
}

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [480, 320],
  [568, 320],
  [844, 390],
  [768, 1024],
  [1440, 900],
] as const) {
  test(`keeps each title and byline on one line at ${width} by ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/books");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const next = page.getByRole("button", { name: "Next book" });
    // The active row also follows the pager when the list is scrollable.
    await Effect.runPromise(
      Effect.forEach(
        books,
        (book) =>
          Effect.promise(async () => {
            await expect(page.locator(".volume h2")).toHaveText(book.title);
            await expect(page.locator(".volume p")).toHaveText(book.author);
            await assertLabels(page);
            await next.click();
          }),
        { concurrency: 1, discard: true }
      )
    );
    await expect(page.locator(".volume h2")).toHaveText(books[0].title);
    await assertLabels(page);
    expect(await page.pageErrors()).toEqual([]);
  });
}
