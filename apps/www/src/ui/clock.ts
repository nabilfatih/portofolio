import type { Html } from "effect/ui/html";
import type { Model } from "#www/src/state";
import { Message } from "#www/src/state";
import type { Sky } from "#www/src/world/weather";
import {
  seasonalDate,
  seasonOf,
  seasons,
  skies,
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

export function weatherIcon({ climate: { minute, weather } }: Model): IconName {
  if (weather !== "Clear") {
    return skyIcons[weather];
  }
  if (minute < 330 || minute > 1110) {
    return "moon";
  }
  return minute < 480 || minute > 960 ? "sunset" : "sun";
}

export function Clock(h: H, m: Model) {
  const { minute, date, weather, lamp } = m.climate;
  return h.div
    .class("float", "time-panel")
    .attrs({ role: "dialog", "aria-label": "Time and weather" })
    .children(
      h.div.class("clock-head").children(
        h.h2("Time & weather"),
        h.button
          .class("tool")
          .attrs({ "aria-label": "Reset time and weather", type: "button" })
          .on("click", Message.ResetClock())
          .children(Icon(h, "reset", 18)),
        h.button
          .class("tool")
          .attrs({ "aria-label": "Close time and weather", type: "button" })
          .on("click", Message.ClosedClock())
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
              : Message.ChangedDate({ date: m.today })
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
                  date !== "" && seasonOf(date) === season ? "true" : "false",
              })
              .on(
                "click",
                Message.ChangedDate({ date: seasonalDate(date, season) })
              )
              .children(season)
          )
        )
    );
}
