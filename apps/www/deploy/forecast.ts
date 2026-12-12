import { DateTime, Effect, Option, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import type { Sky } from "#www/src/world/weather";
import { skies } from "#www/src/world/weather";
import type { Region } from "./solar.ts";
import { SITE_ZONE } from "./stage.ts";

const hour = 3_600_000;
const times = Schema.Struct({
  properties: Schema.Struct({
    timeseries: Schema.Array(
      Schema.Struct({
        time: Schema.String,
        data: Schema.Struct({
          instant: Schema.Struct({
            details: Schema.Struct({ wind_speed: Schema.Finite }),
          }),
          next_1_hours: Schema.optionalKey(
            Schema.Struct({
              summary: Schema.Struct({ symbol_code: Schema.String }),
            })
          ),
        }),
      })
    ),
  }),
});

const record = Schema.Struct({
  expires: Schema.Int,
  modified: Schema.NullOr(Schema.String),
  hours: Schema.Array(
    Schema.Struct({
      at: Schema.Int,
      weather: skies,
      wind: Schema.Int,
    })
  ),
});
type ForecastRecord = typeof record.Type;
export type Store = Pick<Cache, "match" | "put">;

export function condition(symbol: string): Sky | undefined {
  if (symbol.includes("thunder")) {
    return "Storm";
  }
  if (symbol.includes("sleet") || symbol.includes("snow")) {
    return "Snow";
  }
  if (symbol.includes("rain")) {
    return "Rain";
  }
  if (symbol.includes("cloudy") || symbol.startsWith("fog")) {
    return "Clouds";
  }
  if (symbol.startsWith("clearsky") || symbol.startsWith("fair")) {
    return "Clear";
  }
}

const epoch = (date: string | null) =>
  date
    ? DateTime.make(date).pipe(
        Option.map(DateTime.toEpochMillis),
        Option.getOrUndefined
      )
    : undefined;

const cached = Effect.fnUntraced(function* (store: Store, key: Request) {
  const result = yield* Effect.tryPromise(() => store.match(key));
  if (!result) {
    return;
  }
  const raw: unknown = yield* Effect.tryPromise(() => result.json());
  return yield* Schema.decodeUnknownEffect(record)(raw);
});

const load = Effect.fnUntraced(function* (
  { lat, lon }: Region,
  now: number,
  previous: ForecastRecord | undefined
) {
  const request = yield* FetchHttpClient.Fetch;
  const url = new URL(
    "https://api.met.no/weatherapi/locationforecast/2.0/compact"
  );
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  // Start from new headers. Do not copy cookies, referrers or client IPs.
  const response = yield* Effect.tryPromise((signal) =>
    request(url, {
      signal,
      // Workerd on this compatibility date accepts manual or follow.
      // A 3xx result fails the response.ok check without leaving MET.
      redirect: "manual",
      headers: {
        "User-Agent": "NabilFatihStudio/2.0 (+https://nabilfatih.com/contact)",
        "CF-Connecting-IP": "0.0.0.0",
        "X-Forwarded-For": "0.0.0.0",
        Accept: "application/json",
        ...(previous?.modified
          ? { "If-Modified-Since": previous.modified }
          : {}),
      },
    })
  );
  const expires = Math.max(
    now + hour / 4,
    epoch(response.headers.get("Expires")) ?? now + hour
  );
  if (response.status === 304 && previous) {
    return { ...previous, expires };
  }
  if (!response.ok) {
    return;
  }
  const raw: unknown = yield* Effect.tryPromise(() => response.json());
  const { properties } = yield* Schema.decodeUnknownEffect(times)(raw);
  const hours: ForecastRecord["hours"][number][] = [];
  for (const { time, data } of properties.timeseries.slice(0, 12)) {
    const at = epoch(time);
    const weather = condition(data.next_1_hours?.summary.symbol_code ?? "");
    if (at !== undefined && weather) {
      hours.push({
        at,
        weather,
        wind: Math.round(data.instant.details.wind_speed * 3.6),
      });
    }
  }
  return { expires, modified: response.headers.get("Last-Modified"), hours };
});

// Keep the last modification stamp for revalidation, and a few extra hours
// to absorb an upstream outage. Never show an hour that has already passed.
export const forecastAt = Effect.fn("weather.forecastAt")(function* (
  region: Region,
  now: number,
  store: Store | undefined
) {
  const key = new Request(
    `https://${SITE_ZONE}/.forecast/v1/${region.lat}/${region.lon}`
  );
  const prior = store
    ? yield* cached(store, key).pipe(Effect.orElseSucceed(() => undefined))
    : undefined;
  let current = prior;
  if (!prior || prior.expires <= now) {
    const update = yield* load(region, now, prior).pipe(
      Effect.timeout("3500 millis"),
      Effect.orElseSucceed(() => undefined)
    );
    current = update ?? {
      expires: now + 5 * 60_000,
      modified: prior?.modified ?? null,
      hours: prior?.hours ?? [],
    };
    if (store) {
      const entry = Response.json(current, {
        headers: {
          "Cache-Control": "public, max-age=28800",
        },
      });
      yield* Effect.tryPromise(() => store.put(key, entry)).pipe(Effect.ignore);
    }
  }
  const sample = current?.hours.find(({ at }) => at <= now && now < at + hour);
  return { weather: sample?.weather ?? null, wind: sample?.wind ?? 0 };
});
