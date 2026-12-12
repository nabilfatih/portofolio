import { describe, expect, it } from "@effect/vitest";
import { DateTime, Effect } from "effect";
import { FetchHttpClient } from "effect/http";
import type { Store } from "./forecast.ts";
import { condition, forecastAt } from "./forecast.ts";
import { daylightAt, regionOf } from "./solar.ts";
import { weather } from "./weather.ts";

const berlin = { lat: 52.5, lon: 13.5, zone: "Europe/Berlin" };
const december = DateTime.toEpochMillis(
  DateTime.makeUnsafe("2026-12-12T02:05:00Z")
);
const june = DateTime.toEpochMillis(
  DateTime.makeUnsafe("2026-06-21T12:00:00Z")
);
const sample = {
  properties: {
    timeseries: ["rain", "lightsnow"].map((symbol, index) => ({
      data: {
        instant: { details: { wind_speed: 4.3 } },
        next_1_hours: { summary: { symbol_code: symbol } },
      },
      time: `2026-12-12T0${index + 2}:00:00Z`,
    })),
  },
};

describe("regional sky", () => {
  it("uses a coarse cell and ignores incomplete or broken edge metadata", () => {
    expect(
      regionOf({
        latitude: "52.5316",
        longitude: "13.39723",
        timezone: berlin.zone,
      })
    ).toEqual(berlin);
    expect(regionOf(undefined)).toBeUndefined();
    for (const latitude of ["", " ", "s", "-100", "91"]) {
      expect(regionOf({ latitude, longitude: "1.2" })).toBeUndefined();
    }
  });
  it("accounts for winter daylight, summer time, hemispheres and polar nights", () => {
    const winter = daylightAt(berlin, december);
    const summer = daylightAt(berlin, june);
    expect(winter.daylight).toBeGreaterThan(455);
    expect(winter.daylight).toBeLessThan(490);
    expect(summer.daylight).toBeGreaterThan(990);
    expect(summer.noon - winter.noon).toBeGreaterThan(50);
    expect(
      daylightAt({ lat: -6.25, lon: 106.75, zone: "Asia/Jakarta" }, december)
        .south
    ).toBe(true);
    expect(daylightAt({ ...berlin, lat: 78 }, december).daylight).toBe(0);
    expect(daylightAt({ ...berlin, lat: 78 }, june).daylight).toBe(1440);
  });
  it("distinguishes shower severity and ignores unsupported forecasts", () => {
    expect(condition("clearsky_night")).toBe("Clear");
    expect(condition("fair_day")).toBe("Clear");
    expect(condition("partlycloudy_day")).toBe("Clouds");
    expect(condition("fog")).toBe("Clouds");
    expect(condition("rainshowers_day")).toBe("Rain");
    expect(condition("sleetshowers_night")).toBe("Snow");
    expect(condition("heavysnowandthunder")).toBe("Storm");
    expect(condition("unknown")).toBeUndefined();
  });

  it.effect("accepts only GET and ignores a visitor-supplied location", () =>
    Effect.gen(function* () {
      const url = "https://nabilfatih.com/api/weather?lat=42&lon=2";
      const none = yield* weather(
        new Request(url, { headers: { "CF-IPLatitude": "42" } })
      );
      expect(none.status).toBe(204);
      const post = yield* weather(new Request(url, { method: "POST" }));
      expect(post.status).toBe(405);
    })
  );
  it.effect(
    "revalidates only after expiry and selects the current hour from the cached data",
    () => {
      const requests: Request[] = [];
      let last: Response | undefined;
      const cache: Store = {
        match: () => Promise.resolve(last?.clone()),
        put: (_, response) => {
          last = response;
          return Promise.resolve();
        },
      };
      const download: typeof globalThis.fetch = (input, init) => {
        requests.push(new Request(input, init));
        if (requests.length > 1) {
          return Promise.resolve(new Response(null, { status: 304 }));
        }
        return Promise.resolve(
          Response.json(sample, {
            headers: {
              "Last-Modified": "Sat, 12 Dec 2026 02:01:13 GMT",
              Expires: "Sat, 12 Dec 2026 02:42:41 GMT",
            },
          })
        );
      };
      return Effect.gen(function* () {
        const first = yield* forecastAt(berlin, december, cache);
        expect(first).toEqual({ weather: "Rain", wind: 15 });
        const same = yield* forecastAt(berlin, december + 30 * 60_000, cache);
        expect(same).toEqual(first);
        expect(requests).toHaveLength(1);
        expect(requests[0]?.redirect).toBe("manual");
        expect(requests[0]?.url).toBe(
          "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=52.5&lon=13.5"
        );
        const next = yield* forecastAt(berlin, december + 3_600_000, cache);
        expect(next.weather).toBe("Snow");
        expect(requests[1]?.headers.get("If-Modified-Since")).toBe(
          "Sat, 12 Dec 2026 02:01:13 GMT"
        );
        expect(requests[1]?.headers.get("CF-Connecting-IP")).toBe("0.0.0.0");
        const stale = yield* forecastAt(berlin, december + 9_000_000, cache);
        expect(stale.weather).toBeNull();
      }).pipe(Effect.provideService(FetchHttpClient.Fetch, download));
    }
  );
  it.effect(
    "retains solar time when the upstream returns an invalid response",
    () =>
      Effect.gen(function* () {
        const observation = yield* forecastAt(berlin, december, undefined);
        expect(observation).toEqual({ weather: null, wind: 0 });
      }).pipe(
        Effect.provideService(FetchHttpClient.Fetch, () =>
          Promise.resolve(Response.json({}))
        )
      )
  );
});
