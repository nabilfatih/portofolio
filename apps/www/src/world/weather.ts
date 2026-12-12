import { Schema } from "effect";

export const skies = Schema.Literals([
  "Clear",
  "Clouds",
  "Rain",
  "Storm",
  "Snow",
]);
export type Sky = typeof skies.Type;

export const seasons = ["Spring", "Summer", "Autumn", "Winter"] as const;
export type Season = (typeof seasons)[number];

export const LocalTime = Schema.Struct({
  minute: Schema.Int,
  date: Schema.String,
});

export const Forecast = Schema.Struct({
  south: Schema.Boolean,
  noon: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 1439 })),
  daylight: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 1440 })),
  weather: Schema.NullOr(skies),
  wind: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 500 })),
});
export type Forecast = typeof Forecast.Type;

export const Climate = Schema.Struct({
  ...LocalTime.fields,
  live: Schema.Boolean,
  forecast: Schema.NullOr(Forecast),
  weather: skies,
  lamp: Schema.Boolean,
});
export type Climate = typeof Climate.Type;

export const goldenHour = {
  minute: 17 * 60 + 30,
  date: "",
  live: true,
  forecast: null,
  weather: "Clear",
  lamp: true,
} as const satisfies Climate;

export const pad = (time: number) => String(time).padStart(2, "0");

export const timeLabel = (minute: number) =>
  `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;

export function seasonOf(date: string, south = false): Season {
  const month = shifted(Number(date.slice(5, 7)), south);
  if (month >= 3 && month < 6) {
    return "Spring";
  }
  if (month >= 6 && month < 9) {
    return "Summer";
  }
  if (month >= 9 && month < 12) {
    return "Autumn";
  }
  return "Winter";
}

function shifted(month: number, south: boolean) {
  return south ? ((month + 5) % 12) + 1 : month;
}

function daysInMonth(year: number, month: number) {
  if (month === 2) {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

const studioDate = /^\d{4}-\d{2}-\d{2}$/u;
export function validDate(value: string) {
  if (!studioDate.test(value)) {
    return false;
  }
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  return (
    year >= 1900 &&
    year <= 2199 &&
    month > 0 &&
    month <= 12 &&
    day > 0 &&
    day <= daysInMonth(year, month)
  );
}

const middleMonth = {
  Spring: 4,
  Summer: 7,
  Autumn: 10,
  Winter: 1,
} satisfies Record<Season, number>;
export function seasonalDate(date: string, season: Season, south = false) {
  if (!validDate(date)) {
    return date;
  }
  const year = date.slice(0, 4);
  const month = shifted(middleMonth[season], south);
  const day = Math.min(Number(date.slice(8)), daysInMonth(Number(year), month));
  return `${year}-${pad(month)}-${pad(day)}`;
}

export const clamp = (value: number, min = 0, max = 1) =>
  Math.max(min, Math.min(value, max));

export const smooth = (ratio: number) => {
  const x = clamp(ratio);
  return x * x * (3 - 2 * x);
};

// Use the browser's civil time, even when a VPN puts the weather cell in
// another time zone. The hand-set clock always offers the full coastal day.
function solarAngle({ minute, live, forecast }: Climate) {
  if (!(live && forecast)) {
    return ((minute - 360) * Math.PI) / 720;
  }
  const halfDay = forecast.daylight / 2;
  const minutesFromNoon = ((minute - forecast.noon + 2160) % 1440) - 720;
  const distance = Math.abs(minutesFromNoon);
  const phase =
    distance <= halfDay
      ? distance / Math.max(halfDay, 1)
      : 1 + (distance - halfDay) / Math.max(720 - halfDay, 1);
  return (1 + Math.sign(minutesFromNoon) * phase) * Math.PI * 0.5;
}

export function sunlight(climate: Climate) {
  const { minute, weather, live, forecast } = climate;
  const hour = minute / 60;
  const angle = solarAngle(climate);
  let altitude = Math.sin(angle);
  if (live && forecast?.daylight === 0) {
    altitude = -0.5;
  } else if (live && forecast?.daylight === 1440) {
    altitude = Math.max(0.13, altitude);
  }
  const light = smooth((altitude + 0.26) / 0.31);
  const noon = smooth((altitude - 0.12) / 0.55);
  const overcast = {
    Clear: 0,
    Clouds: 0.35,
    Rain: 0.72,
    Storm: 0.96,
    Snow: 0.55,
  }[weather];
  return {
    angle,
    altitude,
    x: 1392 + 90 * -Math.cos(angle),
    // Keep the low rays at the horizon while fitting the midday arc
    // beneath the lintel. The first paint uses the same sky projection.
    y: 416 - (286 * altitude) / (1 + 0.94 * altitude * altitude),
    morning: light * (1 - noon) * smooth((12 - hour) / 1.4),
    daylight: light,
    noon,
    overcast,
    sun: smooth((altitude + 0.12) / 0.24) * (1 - overcast),
    golden: light * (1 - noon) * (1 - overcast),
    wind:
      live && forecast?.weather
        ? clamp(0.72 + forecast.wind / 17, 0.72, 4)
        : { Clear: 1, Clouds: 1.4, Rain: 2, Storm: 3.8, Snow: 0.8 }[weather],
  };
}
