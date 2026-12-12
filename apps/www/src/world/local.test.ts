import { describe, expect, it } from "@effect/vitest";
import { DateTime } from "effect";
import { localTime } from "./local.ts";
import {
  goldenHour,
  seasonalDate,
  seasonOf,
  seasons,
  sunlight,
} from "./weather.ts";

describe("the visitor's clock", () => {
  it("uses device time across midnight and daylight saving time", () => {
    const now = DateTime.toEpochMillis(
      DateTime.makeUnsafe("2026-12-31T17:03:00Z")
    );
    expect(localTime(now, "Asia/Jakarta")).toEqual({
      date: "2027-01-01",
      minute: 3,
    });
    expect(localTime(now, "Europe/Berlin")).toEqual({
      date: "2026-12-31",
      minute: 1083,
    });
    const spring = DateTime.toEpochMillis(
      DateTime.makeUnsafe("2026-03-29T01:00:00Z")
    );
    expect(localTime(spring - 1, "Europe/Berlin").minute).toBe(119);
    expect(localTime(spring, "Europe/Berlin").minute).toBe(180);
  });

  it("round-trips the four seasonal buttons in the southern hemisphere", () => {
    for (const season of seasons) {
      expect(seasonOf(seasonalDate("2026-12-31", season, true), true)).toBe(
        season
      );
    }
    expect(seasonOf("2026-12-12", true)).toBe("Summer");
  });

  it("lights the room for regional daylight and restores tropical dusk with a manual preset", () => {
    const forecast = {
      noon: 720,
      daylight: 480,
      weather: "Clear",
      wind: 10,
      south: false,
    } as const;
    const evening = { ...goldenHour, forecast };
    expect(sunlight(evening).daylight).toBe(0);
    expect(sunlight({ ...evening, live: false }).daylight).toBe(1);
    expect(sunlight({ ...evening, minute: 720 }).noon).toBe(1);
    expect(
      sunlight({
        ...evening,
        minute: 720,
        forecast: { ...forecast, daylight: 0 },
      }).sun
    ).toBe(0);
    expect(
      sunlight({
        ...evening,
        minute: 0,
        forecast: { ...forecast, daylight: 1440 },
      }).daylight
    ).toBe(1);
  });
});
