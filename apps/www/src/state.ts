import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Routes } from "#www/src/routes";
import {
  Climate,
  Forecast,
  goldenHour,
  LocalTime,
  skies,
} from "#www/src/world/weather";

export const expressions = Schema.Literals([
  "Smile",
  "Wink",
  "Wonder",
  "Focus",
]);
// The outer columns turn the eyes and nose together toward the bed or desk.
export const faceColumns = [-8, -6, -4, -2, 0, 2, 4, 6, 8] as const;
// The final rows follow the eyelids and the weight of the head on the pillow.
export const faceRows = [
  ...expressions.literals,
  "Blink",
  "Drowsy",
  "Asleep",
] as const;
export const actions = Schema.Literals([
  "keys",
  "cup",
  "leaves",
  "ship",
  "chair",
  "curtain",
  "reset",
  "closer",
  "wider",
]);

const Dialog = Schema.Literals(["Clock", "Guide"]);

export const Model = Schema.Struct({
  route: Routes,
  studioEntry: Schema.Boolean,
  climate: Climate,
  dialog: Schema.NullOr(Dialog),
  closing: Schema.NullOr(Dialog),
  dismissal: Schema.Int,
  clean: Schema.Boolean,
  sound: Schema.Boolean,
  sleeping: Schema.Boolean,
  expression: expressions,
  story: Schema.Int,
  book: Schema.Int,
  paused: Schema.Boolean,
  previous: Schema.NullOr(Routes),
  entering: Schema.Boolean,
  catAwake: Schema.Boolean,
  fullscreen: Schema.NullOr(Schema.Boolean),
  local: Schema.Struct({
    ...LocalTime.fields,
    forecast: Schema.NullOr(Forecast),
  }),
  interaction: Schema.Int,
  object: actions,
});

export type Model = typeof Model.Type;

export const initial = (route: Model["route"]): Model => ({
  route,
  studioEntry: route._tag === "Studio",
  climate: goldenHour,
  dialog: null,
  closing: null,
  dismissal: 0,
  clean: false,
  sound: false,
  sleeping: false,
  expression: "Smile",
  story: 0,
  book: 0,
  paused: false,
  previous: null,
  entering: false,
  catAwake: false,
  fullscreen: false,
  local: { date: goldenHour.date, minute: goldenHour.minute, forecast: null },
  interaction: 0,
  object: "reset",
});

export const Message = UiSchema.TaggedEnum({
  ChangedRoute: { route: Routes },
  DismissedPage: {},
  FinishedExit: {},
  FirstPaint: {},
  OpenedDialog: { dialog: Dialog },
  DismissedDialog: {},
  FinishedDismissal: { dismissal: Schema.Int },
  Ticked: LocalTime.fields,
  ReceivedForecast: { forecast: Forecast },
  ToggledView: {},
  ToggledCat: {},
  BlockedAudio: {},
  ChangedFullscreen: { active: Schema.NullOr(Schema.Boolean) },
  Touched: { object: actions },
  ChangedTime: { minute: Schema.Int },
  ChangedDate: { date: Schema.String },
  ChangedWeather: { weather: skies },
  ToggledLamp: {},
  ToggledSound: {},
  ToggledPause: {},
  ToggledSleep: {},
  ChangedExpression: {},
  SelectedMemory: { index: Schema.Int },
  SelectedBook: { index: Schema.Int },
  ResetClock: {},
});

export type Message = typeof Message.Type;
