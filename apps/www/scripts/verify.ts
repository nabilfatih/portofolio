import { gzipSync } from "node:zlib";
import { BunRuntime, BunServices } from "@effect/platform-bun";
import { Effect, FileSystem, Schema } from "effect";
import { origin } from "#www/src/content/copy";
import { pages } from "#www/src/routes";
import { shapes } from "#www/src/world/layout";
import { documents } from "./documents.ts";
import { prepaint } from "./prepaint.ts";

class InvalidBuild extends Schema.TaggedError<InvalidBuild>()("InvalidBuild", {
  file: Schema.String,
  reason: Schema.String,
}) {}

function check(file: string, condition: boolean, reason: string) {
  return condition
    ? Effect.void
    : Effect.fail(new InvalidBuild({ file, reason }));
}

const assetsPattern =
  /\/assets\/[\w.-]+\.(?:png|webp|avif|jpg|svg|woff2|css|js)\b/gu;
const titlePattern = /<title[^>]*>(?<title>[^<]+)<\/title>/u;
const jsonPattern =
  /<script type="application\/ld\+json"[^>]*>(?<json>.*?)<\/script>/su;
const headingPattern = /<h1(?:\s|>)/gu;
const platePattern = /data-plate="(?<name>\w+)"/gu;
const unprocessed = /\/generated\/|\/src\/|virtual:effect|__VITE_ASSET__/u;

const checkPage = Effect.fn("verify.page")(function* (
  path: string,
  titles: Set<string>,
  assets: Set<string>
) {
  const fs = yield* FileSystem.FileSystem;
  const stem = path === "/" ? "/index" : path;
  const file = `dist${stem}.html`;
  const html = yield* fs.readFileString(file);
  const title = titlePattern.exec(html)?.groups?.title;
  if (!title || titles.has(title)) {
    return yield* new InvalidBuild({
      file,
      reason: "Title is missing or duplicated",
    });
  }
  titles.add(title);
  // A large inline symbol sheet or hydration state can bury the Markdown
  // index even when the directive is the first line in the source template.
  const body = html.indexOf("<body>");
  const index = html.indexOf("/llms.txt", body);
  yield* check(
    file,
    body >= 0 && index > body && index - body < 512,
    "The Markdown index must appear near the start of the rendered body"
  );
  const url = origin + path;
  yield* check(
    file,
    html.includes(`rel="canonical" href="${url}"`),
    "Missing canonical link"
  );
  yield* check(
    file,
    html.includes(`type="text/markdown" href="${origin}${stem}.md"`),
    "Missing Markdown link"
  );
  yield* check(
    file,
    html.includes('name="description" content="') &&
      html.includes('property="og:image"'),
    "Missing description or sharing image"
  );
  yield* check(
    file,
    html.includes('id="state"') && html.includes('srcset="/assets/'),
    "Missing hydration data or first frame"
  );
  yield* check(
    file,
    html.includes(`<script>${prepaint}</script>`),
    "Clock script differs from the content security policy"
  );
  yield* check(file, !unprocessed.test(html), "Unresolved asset URL");
  yield* check(
    file,
    html.match(headingPattern)?.length === 1,
    "Expected a single top-level heading"
  );
  const json = jsonPattern.exec(html)?.groups?.json ?? "";
  const entity = yield* Schema.decodeEffect(
    Schema.fromJsonString(
      Schema.Struct({
        url: Schema.String,
        mainEntity: Schema.Unknown,
        image: Schema.String,
      })
    )
  )(json);
  yield* check(
    file,
    entity.url === url && entity.image.startsWith(`${origin}/assets/`),
    "Invalid structured data"
  );
  const layers = [...html.matchAll(platePattern)].map(
    (match) => match.groups?.name
  );
  yield* check(
    file,
    Object.keys(shapes).length === layers.length &&
      Object.keys(shapes).every((name) => layers.includes(name)),
    "Missing or duplicate room layer"
  );
  for (const asset of html.match(assetsPattern) ?? []) {
    yield* check(
      file,
      assets.has(asset.slice("/assets/".length)),
      `Broken reference to ${asset}`
    );
  }
});

const verify = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const assets = new Set(yield* fs.readDirectory("dist/assets"));
  const titles = new Set<string>();
  for (const path of pages) {
    yield* checkPage(path, titles, assets);
  }
  const missing = yield* fs.readFileString("dist/404.html");
  yield* check(
    "404.html",
    missing.includes('name="robots" content="noindex"') &&
      !missing.includes('rel="canonical"'),
    "Invalid not-found metadata"
  );
  for (const [name, expected] of documents()) {
    const file = `dist/${name}`;
    const content = yield* fs.readFileString(file);
    yield* check(
      file,
      content.trim() === expected.trim(),
      "Published document is out of sync"
    );
  }
  const js = [...assets].filter((file) => file.endsWith(".js"));
  const bundles = yield* Effect.forEach(js, (file) =>
    fs.readFile(`dist/assets/${file}`)
  );
  const bytes = bundles.reduce(
    (size, bundle) => size + gzipSync(bundle).byteLength,
    0
  );
  yield* check(
    "assets",
    bytes > 0 && bytes < 150 * 1024,
    `Compressed JS is ${bytes} bytes, budget is 150 KiB`
  );
  yield* check(
    "dist",
    !(yield* fs.exists("dist/_worker.js")),
    "Unexpected server code"
  );
  yield* Effect.logInfo(
    `Verified ${pages.length} pages, 404, ${assets.size} immutable assets and ${Math.round(bytes / 1024)} KiB of compressed JavaScript.`
  );
});

verify.pipe(Effect.provide(BunServices.layer), BunRuntime.runMain);
