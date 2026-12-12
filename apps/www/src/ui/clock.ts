import type { Html } from "effect/ui/html";
import { weatherSource } from "#www/src/content/copy";
import type { Model } from "#www/src/state";
import { Message } from "#www/src/state";
import type { Sky } from "#www/src/world/weather";
import {
  seasonalDate,
  seasonOf,
  seasons,
  skies,
  sunlight,
  timeLabel,
} from "#www/src/world/weather";
import type { IconName } from "./icons.ts";
import { Icon } from "./icons.ts";

type H = Html.H<Message>;

const skyIcons: Record<Sky, IconName> = {
  Clear: "sun",
  Clouds: "cloud",
  Rain: "rain",
  Storm: "storm",
  Snow: "snow",
};

function weatherIcon({ climate }: Model): IconName {
  const { weather } = climate;
  if (weather !== "Clear") {
    return skyIcons[weather];
  }
  const sun = sunlight(climate);
  if (sun.daylight < 0.35) {
    return "moon";
  }
  return sun.noon < 0.5 ? "sunset" : "sun";
}

export function Clock(h: H, m: Model) {
  const open = m.dialog === "Clock";
  const time = timeLabel(m.climate.minute);
  return h.div.class("clock-box").children(
    (open || m.closing === "Clock") && TimePanel(h, m),
    h.button
      .class("clock-toggle", "glass")
      .attrs({
        type: "button",
        "aria-label": `Time and weather, ${time}`,
        "aria-expanded": open ? "true" : "false",
      })
      .on(
        "click",
        open
          ? Message.DismissedDialog()
          : Message.OpenedDialog({ dialog: "Clock" })
      )
      .children(
        Icon(h, weatherIcon(m), 22),
        h.span(time),
        Icon(h, open ? "down" : "up", 14)
      )
  );
}

function TimePanel(h: H, m: Model) {
  const { minute, date, weather, lamp, forecast, live } = m.climate;
  return h.div
    .class("float", "time-panel")
    .attr("inert", m.dialog ? undefined : "")
    .attrs({ role: "dialog", "aria-label": "Time and weather" })
    .children(
      h.div.class("clock-head").children(
        h.h2("Time & weather"),
        h.button
          .class("tool")
          .attrs({
            "aria-label": "Reset time and weather",
            type: "button",
            title: "Use local time and weather",
          })
          .on("click", Message.ResetClock())
          .children(Icon(h, "reset", 18)),
        h.button
          .class("tool")
          .attrs({ "aria-label": "Close time and weather", type: "button" })
          .on("click", Message.DismissedDialog())
          .children(Icon(h, "close", 19))
      ),
      h.div.class("clock-readout").children(
        Icon(h, weatherIcon(m), 30),
        h.output.attr("for", "time").children(timeLabel(minute)),
        h.button
          .class("lamp-switch")
          .attrs({ type: "button", "aria-pressed": lamp ? "true" : "false" })
          .on("click", Message.ToggledLamp())
          .children(Icon(h, "lamp", 17), "Lamp")
      ),
      h.input
        .id("time")
        .attrs({
          type: "range",
          "aria-label": "Time of day",
          min: "0",
          max: "1439",
          step: "1",
        })
        .value(String(minute))
        .on("input", ({ value }) =>
          Message.ChangedTime({ minute: Number(value) })
        ),
      h.div.class("time-points").children(
        (
          [
            ["Dawn", 360],
            ["Noon", 720],
            ["Dusk", 1050],
            ["Night", 1290],
          ] as const
        ).map(([label, at]) =>
          h.button
            .key(label)
            .attr("type", "button")
            .on("click", Message.ChangedTime({ minute: at }))
            .children(label)
        )
      ),
      h.div
        .class("weather-options")
        .attr("role", "group")
        .attr("aria-label", "Weather")
        .children(
          skies.literals.map((sky) =>
            h.button
              .key(sky)
              .attrs({
                type: "button",
                "aria-pressed": weather === sky ? "true" : "false",
              })
              .on("click", Message.ChangedWeather({ weather: sky }))
              .children(Icon(h, skyIcons[sky], 22), sky)
          )
        ),
      h.label.class("date").children(
        Icon(h, "calendar", 18),
        h.span("Date"),
        h.input
          .attrs({
            type: "date",
            min: "1900-01-01",
            max: "2199-12-31",
            "aria-label": "Studio date",
          })
          .value(date)
          .on("change", ({ value }) =>
            value
              ? Message.ChangedDate({ date: value })
              : Message.ChangedDate({ date: m.local.date })
          )
      ),
      h.div
        .class("season-options")
        .attr("role", "group")
        .attr("aria-label", "Season")
        .children(
          seasons.map((season) =>
            h.button
              .key(season)
              .attrs({
                type: "button",
                "aria-pressed":
                  date !== "" && seasonOf(date, forecast?.south) === season
                    ? "true"
                    : "false",
              })
              .on(
                "click",
                Message.ChangedDate({
                  date: seasonalDate(date, season, forecast?.south),
                })
              )
              .children(season)
          )
        ),
      h.div.class("local-info").children(
        h.button
          .class("local-switch")
          .attrs({
            "aria-pressed": live ? "true" : "false",
            type: "button",
          })
          .on("click", Message.ResetClock())
          .children(live ? "Local time" : "Use local time"),
        forecast?.weather
          ? h.a.attr("href", weatherSource).children("Weather by MET Norway")
          : h.span("Studio sky")
      )
    );
}
