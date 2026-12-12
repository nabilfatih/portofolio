import { DateTime, Option } from "effect";
import { clamp } from "#www/src/world/weather";

const radian = Math.PI / 180;
const day = 86_400_000;

export interface Region {
  readonly lat: number;
  readonly lon: number;
  readonly zone: string | undefined;
}

interface Location {
  readonly latitude?: string;
  readonly longitude?: string;
  readonly timezone?: string;
}

export function regionOf(cf: Location | undefined): Region | undefined {
  if (!(cf?.latitude?.trim() && cf.longitude?.trim())) {
    return;
  }
  const lat = Number(cf.latitude);
  const lon = Number(cf.longitude);
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) {
    return;
  }
  // No exact coordinates cross the boundary into the forecast service.
  return {
    lat: Math.round(lat * 4) / 4,
    lon: Math.round(lon * 4) / 4,
    zone: cf.timezone,
  };
}

// NOAA's fractional-year approximation. Return minutes of daylight and
// civil noon, never the cell coordinates or the visitor's time zone.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export function daylightAt({ lat, lon, zone }: Region, now: number) {
  const utc = DateTime.makeUnsafe(now);
  const { year } = DateTime.toPartsUtc(utc);
  const start = DateTime.toEpochMillis(
    DateTime.makeUnsafe({ year, month: 1, day: 1 })
  );
  const next = DateTime.toEpochMillis(
    DateTime.makeUnsafe({ year: year + 1, month: 1, day: 1 })
  );
  const phase =
    (2 * Math.PI * Math.floor((now - start) / day)) / ((next - start) / day);
  const { sin, cos } = Math;
  const equation =
    229.18 *
    (0.000_075 +
      0.001_868 * cos(phase) -
      0.032_077 * sin(phase) -
      0.014_615 * cos(2 * phase) -
      0.040_849 * sin(2 * phase));
  const declination =
    0.006_918 -
    0.399_912 * cos(phase) +
    0.070_257 * sin(phase) -
    0.006_758 * cos(2 * phase) +
    0.000_907 * sin(2 * phase) -
    0.002_697 * cos(3 * phase) +
    0.001_48 * sin(3 * phase);
  const latitude = lat * radian;
  const angle =
    (cos(90.833 * radian) - sin(latitude) * sin(declination)) /
    (cos(latitude) * cos(declination));
  const offset = zone
    ? DateTime.makeZoned(now, { timeZone: zone }).pipe(
        Option.map(DateTime.zonedOffset),
        Option.match({ onNone: () => 4 * lon, onSome: (ms) => ms / 60_000 })
      )
    : 4 * lon;
  return {
    south: lat < 0,
    noon: (Math.round(720 + offset - 4 * lon - equation) + 1440) % 1440,
    daylight: Math.round((8 * Math.acos(clamp(angle, -1, 1))) / radian),
  };
}
