import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["{src,deploy,art,scripts}/**/*.test.ts"],
    maxWorkers: 2,
  },
});
