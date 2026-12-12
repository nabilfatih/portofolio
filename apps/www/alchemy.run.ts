import { providers, state, Website } from "@alchemy.run/cloudflare";
import { RemovalPolicy, Stack, Stage } from "alchemy";
import { Effect } from "effect";
import {
  PRODUCTION_DEPLOY_STAGE,
  siteExposure,
  workerName,
} from "#www/deploy/stage";
import { deploySiteZone } from "#www/deploy/zone";

// Keep the production resource IDs and the portfolio's isolated state store.
// HtmlServerVite has no serverOutDir. Cloudflare receives only static files.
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
