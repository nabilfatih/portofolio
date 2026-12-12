import { plugin as htmlServer } from "effect/ui/html/HtmlServerVite";
import type { PreviewServer, ViteDevServer } from "vite";
import { defineConfig } from "vite";
import { glyphs } from "./art/glyphs.ts";
import { prepaint } from "./scripts/prepaint.ts";

// Only Cloudflare supplies a region. Use the same no-location response
// during local development that the Worker sends without this information.
function localWeather(server: ViteDevServer | PreviewServer) {
  server.middlewares.use("/api/weather", (_, response) => {
    response.statusCode = 204;
    response.end();
  });
}

export default defineConfig({
  publicDir: "generated/site",
  build: { target: "es2022", assetsInlineLimit: 0 },
  plugins: [
    {
      name: "studio-weather",
      transformIndexHtml: () => [
        glyphs(),
        { tag: "script", children: prepaint, injectTo: "head" },
      ],
      configureServer: localWeather,
      configurePreviewServer: localWeather,
    },
    htmlServer({ entry: "/src/server.ts", origin: "https://nabilfatih.com" }),
  ],
  server: { host: "127.0.0.1", port: 3100, strictPort: true },
  preview: { host: "127.0.0.1", port: 3100, strictPort: true },
});
