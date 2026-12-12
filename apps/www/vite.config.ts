import { plugin as htmlServer } from "effect/ui/html/HtmlServerVite";
import { defineConfig } from "vite";

export default defineConfig({
  publicDir: "generated/site",
  build: { target: "es2022", assetsInlineLimit: 0 },
  plugins: [
    htmlServer({ entry: "/src/server.ts", origin: "https://nabilfatih.com" }),
  ],
  server: { host: "127.0.0.1", port: 3100, strictPort: true },
  preview: { host: "127.0.0.1", port: 3100, strictPort: true },
});
