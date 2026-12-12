import { Schema } from "effect";
import { Command, Component, Router } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { metadata } from "#www/src/content/meta";
import { Routes } from "#www/src/routes";
import { expressions, initial, Message, Model } from "#www/src/state";
import { BookRef, PanelRef } from "#www/src/ui/pages";
import { DockRef, Studio } from "#www/src/view";
import { clamp, goldenHour, validDate } from "#www/src/world/weather";

const revealBook = (index: number) =>
  HtmlCommand.scrollIntoView(BookRef.at(String(index)), () => Component.noop, {
    block: "nearest",
    inline: "nearest",
  });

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
        dialog: null,
        closing: null,
      });
      if (route._tag === "Books" && !entering) {
        return changed.run(revealBook($.model.book));
      }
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
    FirstPaint: ($) => {
      const shown = $.evolve({ entering: false });
      return $.model.route._tag === "Books"
        ? shown.run(revealBook($.model.book))
        : shown;
    },
    FinishedExit: ($) => $.evolve({ previous: null }),
    DismissedPage: ($) =>
      $.run(Router.push(Routes, Routes.Studio()).pipe(Command.asNoop)),
    OpenedDialog: ($, { dialog }) => $.evolve({ dialog, closing: null }),
    DismissedDialog: ($) => {
      if (!$.model.dialog) {
        return $.model;
      }
      const dismissal = $.model.dismissal + 1;
      return $.evolve({ dialog: null, closing: $.model.dialog, dismissal }).run(
        HtmlCommand.waitForAnimations(DockRef, () =>
          Message.FinishedDismissal({ dismissal })
        )
      );
    },
    FinishedDismissal: ($, { dismissal }) =>
      $.model.closing && dismissal === $.model.dismissal
        ? $.evolve({ closing: null })
        : $.model,
    ToggledView: ($) =>
      $.evolve({ clean: !$.model.clean, dialog: null, closing: null }),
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
    ToggledSleep: ($) =>
      $.evolve({ sleeping: !$.model.sleeping, dialog: null, closing: null }),
    ChangedExpression: ($) => {
      const poses = expressions.literals;
      const next = (poses.indexOf($.model.expression) + 1) % poses.length;
      return $.evolve({ expression: poses[next] ?? "Smile" });
    },
    SelectedMemory: ($, { index }) => $.evolve({ story: index }),
    SelectedBook: ($, { index }) => {
      const next = $.evolve({ book: index });
      return $.model.route._tag === "Books"
        ? next.run(revealBook(index))
        : next;
    },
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
