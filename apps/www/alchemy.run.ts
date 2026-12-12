import { providers, state, Website, Worker } from "@alchemy.run/cloudflare";
import { RemovalPolicy, Stack, Stage } from "alchemy";
import { Effect } from "effect";
import {
  PRODUCTION_DEPLOY_STAGE,
  SITE_ZONE,
  siteExposure,
  workerName,
} from "#www/deploy/stage";
import { deploySiteZone } from "#www/deploy/zone";

// Keep the production resource IDs and the portfolio's isolated state store.
// Keep every page static. Only the regional forecast needs an edge handler.
export default Stack(
  "Portfolio",
  {
    providers: providers(),
    state: state({ workerName: "alchemy-state-store-portfolio" }),
  },
  Effect.gen(function* () {
    const stage = yield* Stage;
    const production = stage === PRODUCTION_DEPLOY_STAGE;
    if (production) {
      yield* deploySiteZone().pipe(RemovalPolicy.retain());
      yield* Worker("Weather", {
        name: "nabilfatih-weather",
        main: "./deploy/weather.ts",
        workersDev: false,
        routes: [{ pattern: `${SITE_ZONE}/api/weather`, zoneName: SITE_ZONE }],
      }).pipe(RemovalPolicy.retain());
    }
    const site = yield* Website.EffectUI("Web", {
      assets: {
        htmlHandling: "drop-trailing-slash",
        notFoundHandling: "404-page",
      },
      dev: { port: 3100, strictPort: true },
      name: workerName(stage),
      ...siteExposure(stage),
    }).pipe(RemovalPolicy.retain(production));

    return { url: site.url.as<string>() };
  })
);
