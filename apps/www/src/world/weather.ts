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

export const Climate = Schema.Struct({
  minute: Schema.Int,
  date: Schema.String,
  weather: skies,
  lamp: Schema.Boolean,
});
export type Climate = typeof Climate.Type;

export const goldenHour = {
  minute: 17 * 60 + 30,
  date: "",
  weather: "Clear",
  lamp: true,
} as const satisfies Climate;

export const pad = (time: number) => String(time).padStart(2, "0");

export const timeLabel = (minute: number) =>
  `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;

export function seasonOf(date: string): Season {
  const month = Number(date.slice(5, 7));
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
export function seasonalDate(date: string, season: Season) {
  if (!validDate(date)) {
    return date;
  }
  const year = date.slice(0, 4);
  const month = middleMonth[season];
  const day = Math.min(Number(date.slice(8)), daysInMonth(Number(year), month));
  return `${year}-${pad(month)}-${pad(day)}`;
}

export const clamp = (value: number, min = 0, max = 1) =>
  Math.max(min, Math.min(value, max));

export const smooth = (ratio: number) => {
  const x = clamp(ratio);
  return x * x * (3 - 2 * x);
};

export function sunlight({ minute, weather }: Climate) {
  const hour = minute / 60;
  const angle = ((hour - 6) * Math.PI) / 12;
  const altitude = Math.sin(angle);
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
    y: 416 - 286 * altitude,
    morning: light * (1 - noon) * smooth((12 - hour) / 1.4),
    daylight: light,
    noon,
    overcast,
    sun: smooth((altitude + 0.12) / 0.24) * (1 - overcast),
    golden: light * (1 - noon) * (1 - overcast),
    wind: { Clear: 1, Clouds: 1.4, Rain: 2, Storm: 3.8, Snow: 0.8 }[weather],
  };
}
