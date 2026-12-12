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
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
    { name: "firefox", use: { browserName: "firefox" } },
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
