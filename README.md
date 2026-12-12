# Nabil Fatih’s studio

[nabilfatih.com](https://nabilfatih.com) is an illustrated portfolio. The screen opens [selected work](https://nabilfatih.com/work), the board tells [my story](https://nabilfatih.com/story), and the envelope opens [contact details](https://nabilfatih.com/contact). A [printable CV](https://nabilfatih.com/resume) collects the public work and education record.

## Local development

Use Node.js 24 and Bun 1.4.5 from the repository root.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [the local studio](http://127.0.0.1:3100). The first run draws the artwork before starting Vite. Rerun `bun run --filter www art` after changing the illustration or its source content.

## How the room works

- `apps/www/src/app.ts` defines a native Effect UI component. Its model owns the route, time, weather and interactions. The scoped mount in `src/world/mount.ts` owns browser listeners, the camera, frame callbacks, and opt-in Web Audio.
- `apps/www/art` draws geometry, textures, faces and lettering with TypeScript and SVG paths. The live room, books, story prints and project illustrations use the vector originals at every zoom level. Sharp prepares the responsive first frame and WebP fallbacks for individual drawings that fail to decode. The camera uses depth-dependent transforms. The desk equipment uses a pinhole projection in metres. The character uses articulated cutouts, and the water and weather use canvas.
- `apps/www/scripts/prepaint.ts` sets the local time and light before hydration. The headers allow the exact script by its SHA-256 hash. The build verifies those bytes in every prerendered page.
- `apps/www/src/world/pose.ts` owns the chair and bed poses. The camera and the joints follow the same clock. `world/arms.ts` projects each shoulder separately and solves for the elbow while the hand supports the body on the bed. The browser tests measure the chin against the collar, the depth of the headphones relative to each sleeve, the wrist attachments, the shoulder span, the hand clearance and the heels in both directions.
- On constrained devices `world/raster.ts` paints those same poses onto one canvas and keeps controls in the DOM. The compositor reuses the same SVG files as the DOM. `world/composite.ts` clips the coast to the window and caches stable layers only when a slower renderer has come to rest. Keep animated parts such as clock hands, the curtain, the keyboard shadow and the character outside those static groups. `world/texture.ts` keeps a small moving preview and re-renders the visible crop at rest, including the selected gaze and seasonal tint. `art/sampling.ts` budgets the backup textures. Check both rendering paths when adding a new material or moving object.
- The spines, covers and reading list share the titles in `apps/www/src/content/books.ts`. The browser tests in `apps/www/tests/books.spec.ts` check that each title and author has its own unbroken line on the cover and in the list, in both portrait and landscape.
- `apps/www/src/content` provides the public facts and links. `scripts/prepare.ts` in the same app generates artwork, Markdown, the sitemap, redirects and response headers. Vite fingerprints the assets and Effect UI prerenders every page. The first frame and normal navigation work before hydration.
- `apps/www/src/routes.ts` lists public URLs and legacy redirects. Each page has an HTML version and a Markdown equivalent. Production also supports `Accept: text/markdown` through Cloudflare Transform Rules. The full index is at [llms.txt](https://nabilfatih.com/llms.txt).
- `repos/effect` is the read-only source tree for the installed Effect release. The application imports its dependencies from the workspace installation.

## Checks

```sh
bun run security:audit
bun run check
(cd apps/www && bun run playwright install --only-shell chromium firefox webkit)
bun run test:browser
```

The standard check verifies filenames, the upstream source tree, lint, Effect diagnostics, types, unit tests and the generated site. The browser suite uses the production build on a temporary loopback port and runs one browser at a time. Set `PORTFOLIO_TEST_URL` to test an existing deployment. Run `bun run agent-docs` against production after a release.

The scene supports drag, pinch, wheel, arrows, Page Up, Page Down, Home, Escape, plus and minus. The compass opens room controls. The camera hides them for an unobstructed view. Motion respects the system preference and the pause button. Sound starts only after activation and uses no recordings or microphone access.

## Cloudflare

`apps/www/alchemy.run.ts` uses Alchemy’s `Website.EffectUI` in static mode. Cloudflare serves the generated files directly. The separate `nabilfatih-weather` Worker handles only `/api/weather` in production. It rounds Cloudflare’s network location to a quarter-degree cell and caches a small hourly forecast from MET Norway. Local previews use the device clock without a forecast. The production zone, apex and www redirect stay with the existing portfolio stack and its dedicated state store. Other stages do not claim the public domain.

An operator with the project’s Cloudflare profile can inspect a plan, then deploy when authorised.

```sh
bun run --filter www plan
bun run deploy:prod
bun run agent-docs
```

The production workflow can also deploy a main push or a manual dispatch when `DEPLOY_ENABLED` is true and the repository has `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Never commit credentials or local state.

## Credits and rights

[Allo](https://allo.joshpuckett.me/) by Josh Puckett is self-hosted as a Latin subset of version 1.2.4 with variable weight. The interface and the illustrated lettering use the same file. [Hugeicons Free](https://hugeicons.com/) supplies the icon paths. Both licences are in `apps/www/public/font`. Original illustration, writing and code are all rights reserved. Third-party packages and vendored source retain their own licences.
