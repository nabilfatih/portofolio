import { defineConfig } from "@playwright/test";

const local = "http://127.0.0.1:4317";
const site = process.env.PORTFOLIO_TEST_URL;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  reporter: "line",
  use: {
    baseURL: site ?? local,
    viewport: { width: 1380, height: 840 },
    locale: "en-US",
  },
  // The multi-contact input suite uses Chrome DevTools Protocol.
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    {
      name: "webkit",
      testIgnore: "**/touch.spec.ts",
      use: { browserName: "webkit" },
    },
    {
      name: "firefox",
      testIgnore: "**/touch.spec.ts",
      use: { browserName: "firefox" },
    },
  ],
  ...(site
    ? {}
    : {
        webServer: {
          command: "bun run vite preview --port 4317 --strictPort",
          url: local,
          reuseExistingServer: false,
        },
      }),
});
