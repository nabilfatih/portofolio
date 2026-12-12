import { describe, expect, it } from "@effect/vitest";
import {
  goldenHour,
  seasonalDate,
  seasonOf,
  seasons,
  skies,
  sunlight,
  timeLabel,
  validDate,
} from "./weather.ts";

describe("studio calendar", () => {
  it("round-trips the four seasonal presets, including the last day of a month", () => {
    for (const season of seasons) {
      const date = seasonalDate("2028-12-31", season);
      expect(validDate(date)).toBe(true);
      expect(seasonOf(date)).toBe(season);
    }
    expect(seasonalDate("2028-08-31", "Spring")).toBe("2028-04-30");
  });
  it("validates leap years and bounds the date input", () => {
    expect(validDate("2000-02-29")).toBe(true);
    for (const date of [
      "1900-02-29",
      "2199-02-29",
      "2200-10-01",
      "2026-04-31",
      "2026-01-00",
      "2026-13-09",
      "",
      "2026-1-2",
    ]) {
      expect(validDate(date)).toBe(false);
    }
  });
  it("shows a full day with leading zeroes", () => {
    expect(timeLabel(0)).toBe("00:00");
    expect(timeLabel(307)).toBe("05:07");
    expect(timeLabel(1439)).toBe("23:59");
  });
});

describe("coastal sky", () => {
  it("matches the first frame and keeps sunlight continuous through midnight", () => {
    const at = (minute: number) => sunlight({ ...goldenHour, minute });
    const sunset = sunlight(goldenHour);
    expect(sunset.x).toBeCloseTo(1481.23, 1);
    expect(sunset.y).toBeGreaterThan(376);
    expect(sunset.y).toBeLessThan(381);
    expect(at(0).sun).toBe(0);
    expect(at(720).noon).toBe(1);
    expect(at(1439).daylight).toBe(at(0).daylight);
    expect(at(380).x).toBeLessThan(at(1010).x);
  });
  it("bounds all opacity channels and makes storm wind stronger", () => {
    for (const weather of skies.literals) {
      for (let minute = 0; minute < 1440; minute += 7) {
        const light = sunlight({ ...goldenHour, weather, minute });
        const channels = [
          light.daylight,
          light.morning,
          light.noon,
          light.overcast,
          light.sun,
          light.golden,
        ];
        expect(channels.every((value) => value >= 0 && value <= 1)).toBe(true);
      }
    }
    expect(sunlight({ ...goldenHour, weather: "Storm" }).wind).toBeGreaterThan(
      sunlight(goldenHour).wind
    );
  });
});
