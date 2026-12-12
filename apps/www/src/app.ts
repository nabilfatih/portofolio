import { Schema } from "effect";
import { Command, Router } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { metadata } from "#www/src/content/meta";
import { Routes } from "#www/src/routes";
import { expressions, initial, Message, Model } from "#www/src/state";
import { PanelRef } from "#www/src/ui/pages";
import { Studio } from "#www/src/view";
import { clamp, goldenHour, validDate } from "#www/src/world/weather";

export const Portfolio = Html.component({
  name: "Portfolio",
  props: Schema.Struct({ route: Routes }),
  model: Model,
  message: Message,
}).make({
  init: ($) => initial($.props.route),
  update: {
    ChangedRoute: ($, { route }) => {
      const current = $.model.route;
      const back = route._tag === "Studio" && current._tag !== "Studio";
      // Only a newly mounted sheet needs a starting pose. If a visitor
      // reopens it during dismissal, reverse the running CSS transition.
      const entering =
        current._tag === "Studio" &&
        route._tag !== "Studio" &&
        $.model.previous === null;
      const changed = $.evolve({
        route,
        entering,
        previous: back ? current : null,
        clean: false,
        clock: false,
        help: false,
      });
      if (entering) {
        return changed.run(
          HtmlCommand.waitForPaint(() => Message.FirstPaint())
        );
      }
      return back
        ? changed.run(
            HtmlCommand.waitForAnimations(PanelRef, () =>
              Message.FinishedExit()
            )
          )
        : changed;
    },
    FirstPaint: ($) => $.evolve({ entering: false }),
    FinishedExit: ($) => $.evolve({ previous: null }),
    DismissedPage: ($) =>
      $.run(Router.push(Routes, Routes.Studio()).pipe(Command.asNoop)),
    ToggledHelp: ($) => $.evolve({ help: !$.model.help, clock: false }),
    ToggledView: ($) =>
      $.evolve({ clean: !$.model.clean, help: false, clock: false }),
    ToggledCat: ($) => $.evolve({ catAwake: !$.model.catAwake }),
    BlockedAudio: ($) => $.evolve({ sound: false }),
    ChangedFullscreen: ($, { active }) => $.evolve({ fullscreen: active }),
    Ticked: ($, { date, minute }) =>
      $.evolve({
        local: (local) => ({ ...local, date, minute }),
        climate: (c) => (c.live ? { ...c, date, minute } : c),
      }),
    ReceivedForecast: ($, { forecast }) =>
      $.evolve({
        // A late hemisphere update must not reinterpret a manual season.
        local: (local) => ({ ...local, forecast }),
        climate: (c) =>
          c.live
            ? { ...c, forecast, weather: forecast.weather ?? c.weather }
            : c,
      }),
    Touched: ($, { object }) =>
      $.evolve({ interaction: $.model.interaction + 1, object }),
    OpenedClock: ($) => $.evolve({ clock: true, help: false }),
    ClosedClock: ($) => $.evolve({ clock: false }),
    ChangedTime: ($, { minute }) =>
      $.evolve({
        climate: (c) => ({ ...c, live: false, minute: clamp(minute, 0, 1439) }),
      }),
    ChangedDate: ($, { date }) =>
      $.evolve({
        climate: (c) => ({
          ...c,
          live: false,
          date: validDate(date) ? date : $.model.local.date,
        }),
      }),
    ChangedWeather: ($, { weather }) =>
      $.evolve({ climate: (c) => ({ ...c, live: false, weather }) }),
    ToggledLamp: ($) => $.evolve({ climate: (c) => ({ ...c, lamp: !c.lamp }) }),
    ToggledSound: ($) => $.evolve({ sound: !$.model.sound }),
    ToggledPause: ($) => $.evolve({ paused: !$.model.paused }),
    ToggledSleep: ($) => $.evolve({ sleeping: !$.model.sleeping, help: false }),
    ChangedExpression: ($) => {
      const poses = expressions.literals;
      const next = (poses.indexOf($.model.expression) + 1) % poses.length;
      return $.evolve({ expression: poses[next] ?? "Smile" });
    },
    SelectedMemory: ($, { index }) => $.evolve({ story: index }),
    SelectedBook: ($, { index }) => $.evolve({ book: index }),
    ResetClock: ($) =>
      $.evolve({
        climate: {
          ...goldenHour,
          ...$.model.local,
          weather: $.model.local.forecast?.weather ?? goldenHour.weather,
        },
      }),
  },
  subscriptions: ({ model }) => [
    Router.subscription(Routes, model.route, (route) =>
      Message.ChangedRoute({ route })
    ),
  ],
  head: ({ model }) => metadata(model.route, model.studioEntry),
  view: Studio,
});
