import type { Html } from "effect/ui/html";
import { descriptions } from "#www/src/content/copy";
import { identity } from "#www/src/content/story";
import { Routes } from "#www/src/routes";
import type { Model } from "#www/src/state";
import { Message } from "#www/src/state";
import { Clock, weatherIcon } from "#www/src/ui/clock";
import type { IconName } from "#www/src/ui/icons";
import { Icon } from "#www/src/ui/icons";
import { Reading } from "#www/src/ui/pages";
import { Stage } from "#www/src/ui/stage";
import { Explore } from "#www/src/world/mount";
import { timeLabel } from "#www/src/world/weather";

type H = Html.H<Message>;

function Navigation(h: H, m: Model) {
  return h.nav
    .key("navigation")
    .class("main-nav")
    .attr("aria-label", "Portfolio")
    .children(
      m.sound &&
        m.route._tag !== "Studio" &&
        tool(h, "Mute music", "sound", Message.ToggledSound()),
      h.a
        .attrs({
          href: Routes.Work.href(),
          "aria-current":
            m.route._tag === "Work" || m.route._tag === "Project"
              ? "page"
              : undefined,
        })
        .children("Work"),
      h.a
        .attrs({
          href: Routes.Story.href(),
          "aria-current":
            m.route._tag === "Story" || m.route._tag === "Resume"
              ? "page"
              : undefined,
        })
        .children("Story"),
      h.a
        .class("contact-link")
        .attrs({
          href: Routes.Contact.href(),
          "aria-label": "Contact",
          "aria-current": m.route._tag === "Contact" ? "page" : undefined,
        })
        .children(
          h.span("Contact"),
          Icon(h, "outside", 16),
          Icon(h, "mail", 19)
        )
    );
}

function tool(h: H, label: string, icon: IconName, click: Message) {
  return h.button
    .class("tool")
    .attrs({ type: "button", "aria-label": label, title: label })
    .on("click", click)
    .children(Icon(h, icon));
}

function help(h: H) {
  return h.div
    .class("float", "guide")
    .attrs({ role: "dialog", "aria-label": "Explore the studio" })
    .children(
      h.div
        .class("clock-head")
        .children(
          h.h2("Explore the studio"),
          tool(h, "Close guide", "close", Message.ToggledHelp())
        ),
      h.p(
        "Drag to look around. Scroll to move between objects. Pinch or use + and − to zoom."
      ),
      h.div
        .class("zoom-controls")
        .children(
          tool(h, "Zoom out", "less", Message.Touched({ object: "wider" })),
          tool(h, "Reset view", "home", Message.Touched({ object: "reset" })),
          tool(h, "Zoom in", "more", Message.Touched({ object: "closer" })),
          tool(h, "Hide controls", "camera", Message.ToggledView())
        ),
      h.div.class("quick-links").children(
        h.a.attr("href", "/books").children(Icon(h, "story", 17), "Bookshelf"),
        h.button
          .attr("type", "button")
          .on("click", Message.ToggledSleep())
          .children(Icon(h, "sleep", 17), "Bed"),
        h.button
          .attr("type", "button")
          .on("click", Message.OpenedClock())
          .children(Icon(h, "sunset", 17), "Weather")
      )
    );
}

function Dock(h: H, m: Model) {
  return h.footer
    .key("controls")
    .class("dock")
    .children(
      h.div.class("clock-box").children(
        m.clock && Clock(h, m),
        h.button
          .class("clock-toggle", "glass")
          .attrs({
            type: "button",
            "aria-label": `Time and weather, ${timeLabel(m.climate.minute)}`,
            "aria-expanded": m.clock ? "true" : "false",
          })
          .on("click", m.clock ? Message.ClosedClock() : Message.OpenedClock())
          .children(
            Icon(h, weatherIcon(m), 22),
            h.span(timeLabel(m.climate.minute)),
            Icon(h, m.clock ? "down" : "up", 14)
          )
      ),
      m.sleeping
        ? h.button
            .class("glass", "wake")
            .attrs({ "aria-label": "Wake up", type: "button" })
            .on("click", Message.ToggledSleep())
            .children(Icon(h, "sun", 19), "Wake up")
        : h.button
            .class("explore")
            .attrs({
              type: "button",
              "aria-label":
                "Scroll to explore, drag to explore, or open room controls",
              "aria-expanded": m.help ? "true" : "false",
            })
            .on("click", Message.ToggledHelp())
            .children(
              h.span
                .class("desktop-hint")
                .children(Icon(h, "scroll", 18), "Scroll to explore"),
              h.span
                .class("touch-hint")
                .children(Icon(h, "drag", 18), "Drag to explore"),
              h.span
                .class("roaming")
                .children(Icon(h, "compass", 18), "Explore")
            ),
      h.div.class("glass", "sound-box").children(
        m.help && help(h),
        h.button
          .class("music", "tool")
          .attrs({
            type: "button",
            title: m.sound ? "Mute music" : "Play music",
            "aria-label": m.sound ? "Mute music" : "Play music",
            "aria-pressed": m.sound ? "true" : "false",
            "data-audio": "",
          })
          .on("click", Message.ToggledSound())
          .children(Icon(h, m.sound ? "sound" : "music", 19), h.span("Music")),
        tool(
          h,
          m.paused ? "Resume motion" : "Pause motion",
          m.paused ? "play" : "pause",
          Message.ToggledPause()
        ),
        m.fullscreen === null
          ? tool(h, "Hide controls", "camera", Message.ToggledView())
          : h.button
              .class("tool")
              .attrs({
                type: "button",
                "aria-label": m.fullscreen ? "Exit full screen" : "Full screen",
                "data-expand": "",
              })
              .children(Icon(h, m.fullscreen ? "shrink" : "expand", 18))
      )
    );
}

export const Studio = (h: H, model: Model) =>
  h.main
    .class("portfolio")
    .attrs({
      "data-page": model.route._tag,
      "data-clean": model.clean ? "" : undefined,
      "data-rest": String(model.sleeping),
      "data-paused": String(model.paused),
    })
    .onMount(Explore({ model }))
    .children(
      // Stable siblings hold the live DOM refs for the lifetime of the mount.
      h.div
        .key("content")
        .children(
          model.route._tag === "Studio" &&
            h.div
              .class("sr")
              .children(
                h.h1(identity.fullName, " · ", identity.title),
                h.p(descriptions.Studio.description)
              ),
          Reading(h, model)
        ),
      Navigation(h, model),
      Stage(h, model),
      h.div
        .key("status")
        .class("status")
        .attrs({ role: "status", "aria-live": "polite" }),
      model.route._tag === "Studio" && Dock(h, model),
      model.clean &&
        h.button
          .key("restore")
          .class("restore", "glass")
          .attr("type", "button")
          .on("click", Message.ToggledView())
          .children("Show controls")
    );
