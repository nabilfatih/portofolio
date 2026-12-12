import { Clock, Effect, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { Message } from "#www/src/state";
import type { Send } from "./gestures.ts";
import { Forecast } from "./weather.ts";

const minute = 60_000;

export function localTime(now: number, timeZone?: string) {
  // Resolve the system zone on every tick, including after a travelling
  // laptop wakes up. Use Gregorian parts rather than parsing a locale string.
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(now);
  const part = (name: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === name)?.value;
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    minute: Number(part("hour")) * 60 + Number(part("minute")),
  };
}

const returned = Effect.callback<void>((resume) => {
  const change = () => {
    if (!document.hidden) {
      resume(Effect.void);
    }
  };
  document.addEventListener("visibilitychange", change);
  return Effect.sync(() =>
    document.removeEventListener("visibilitychange", change)
  );
});

export const syncClock = (send: Send) =>
  Effect.forever(
    Effect.gen(function* () {
      const now = yield* Clock.currentTimeMillis;
      if (!document.hidden) {
        send(Message.Ticked(localTime(now)));
      }
      yield* returned.pipe(Effect.timeoutOption(minute - (now % minute)));
    })
  );

const region = Effect.fnUntraced(function* (send: Send) {
  const request = yield* FetchHttpClient.Fetch;
  const response = yield* Effect.tryPromise((signal) =>
    request("/api/weather", {
      signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    })
  );
  if (response.status !== 200) {
    return;
  }
  const value: unknown = yield* Effect.tryPromise(() => response.json());
  const forecast = yield* Schema.decodeUnknownEffect(Forecast)(value);
  send(Message.ReceivedForecast({ forecast }));
});

// Weather never blocks the first paint or the clock. Wait for the visitor to
// enter the room before requesting a forecast, then refresh while visible.
export const syncForecast = (send: Send) =>
  Effect.forever(
    Effect.gen(function* () {
      if (document.hidden) {
        yield* returned;
      }
      yield* region(send).pipe(Effect.timeout("5 seconds"), Effect.ignore);
      yield* Effect.sleep("30 minutes");
    })
  );
