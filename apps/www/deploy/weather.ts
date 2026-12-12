import { Clock, Effect } from "effect";
import type { Forecast } from "#www/src/world/weather";
import { forecastAt } from "./forecast.ts";
import { daylightAt, regionOf } from "./solar.ts";

type EdgeRequest = Request & { readonly cf?: Parameters<typeof regionOf>[0] };
const headers = {
  "Cache-Control": "private, max-age=600",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex",
};

export const weather = Effect.fn("weather.serve")(function* (
  request: EdgeRequest
) {
  if (request.method !== "GET") {
    return new Response(null, { status: 405, headers: { Allow: "GET" } });
  }
  const region = regionOf(request.cf);
  if (!region) {
    return new Response(null, {
      status: 204,
      headers: { ...headers, "Cache-Control": "no-store" },
    });
  }
  const now = yield* Clock.currentTimeMillis;
  const cache = (
    globalThis.caches as (CacheStorage & { default?: Cache }) | undefined
  )?.default;
  const observation = yield* forecastAt(region, now, cache);
  return Response.json(
    {
      ...daylightAt(region, now),
      ...observation,
    } satisfies Forecast,
    {
      headers: observation.weather
        ? headers
        : { ...headers, "Cache-Control": "private, max-age=60" },
    }
  );
});

export default {
  fetch(request: EdgeRequest) {
    return Effect.runPromise(weather(request));
  },
};
