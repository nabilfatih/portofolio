# Portfolio repository guide

## Scope

This repository is Nabil Fatih’s public portfolio. Keep the coastal studio, its direct navigation and the print view usable on small screens, by keyboard and with reduced motion.

## Architecture

- `apps/www` is the deployable native Effect UI application. Every route is prerendered to a static file. Keep the main site in static asset mode. The only runtime endpoint is the separate regional weather Worker.
- `apps/www/alchemy.run.ts` and `apps/www/deploy` own the infrastructure. Check the Alchemy documentation and installed provider source before changing any resource. Keep the portfolio’s state isolated.
- `apps/www/src/content` owns public facts, prose and links. Confirm changes with primary sources and never publish private details from source documents.
- `apps/www/art` owns original programmatic illustrations. Use code and Allo for all lettering. Do not generate or trace AI images. Keep icon paths and third-party licences attributable.
- `apps/www/src/world` owns layout, projection, animation, input and audio. Preserve physical contact, occlusion and the direction of screens. Check idle motion, navigation and both directions of the nap sequence in portrait and landscape.
- `apps/www/scripts` prepares the generated material and checks the final output. Edit the sources, never `generated` or `dist`.

## Commands

Use Node.js 24 and Bun from the root.

- `bun run dev` starts the site on port 3100.
- `bun run --filter www art` refreshes generated documents and artwork.
- `bun run filenames` enforces at most two hyphen-separated words per source or asset filename, excluding conventional test and config suffixes.
- `bun run check` validates the source, types, tests and production build. Run `bun run security:audit` for dependencies.
- `bun run test:browser` checks the built site. Follow the setup in the README for browser binaries.
- `bun run agent-docs` checks the public deployment.

## Guardrails

Keep code direct, readable and owned by its domain. Action links and buttons use normal font weight. Share design tokens across the app. Preserve legacy redirects and Markdown equivalents when changing routes. Do not deploy without explicit authorisation.

## Vendored source

`repos/effect` is a read-only Git subtree pinned to the same Effect v4 release used by `apps/www`. Use it for implementation, tests and migration behaviour. Do not import from it, edit it or run upstream repository checks as part of portfolio verification. Update the subtree, its source check and the installed Effect packages together.
