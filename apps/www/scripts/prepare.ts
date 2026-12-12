import { BunRuntime, BunServices } from "@effect/platform-bun";
import { Effect, FileSystem } from "effect";
import { render } from "#www/art/render";
import { documents } from "./documents.ts";

// Keep source files, generated static documents and fingerprinted art apart.
const prepare = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const site = "generated/site";
  yield* fs.makeDirectory("generated", { recursive: true });
  yield* fs.remove(site, { force: true, recursive: true });
  yield* fs.copy("public", site);
  yield* fs.makeDirectory(`${site}/work`, { recursive: true });
  for (const [path, text] of documents()) {
    yield* fs.writeFileString(`${site}/${path}`, `${text.trim()}\n`);
  }
  yield* render;
});

prepare.pipe(Effect.provide(BunServices.layer), BunRuntime.runMain);
