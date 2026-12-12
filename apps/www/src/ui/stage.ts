import type { Html } from "effect/ui/html";
import { art } from "#www/src/images";
import type { Model } from "#www/src/state";
import { faceColumns, faceRows, Message } from "#www/src/state";
import { wallClock } from "#www/src/world/geometry";
import type { Bounds, Plate } from "#www/src/world/layout";
import { opening, placement, shapes } from "#www/src/world/layout";
import type { Target } from "#www/src/world/targets";
import { targets } from "#www/src/world/targets";

type H = Html.H<Message>;

function Layer(h: H, name: Plate) {
  const atlas =
    name === "features"
      ? `;background-size:${100 * faceColumns.length}% ${100 * faceRows.length}%`
      : "";
  return h.div.class("paint", `p-${name}`).attrs({
    "data-plate": name,
    style: placement(shapes[name]) + atlas,
  });
}

function Hands(h: H, minute: number, preview = false) {
  const box: Bounds = [wallClock.x - 50, wallClock.y - 50, 100, 100];
  return h.svg
    .class("dial", preview ? "first-dial" : "")
    .attrs({
      viewBox: "0 0 100 100",
      style: placement(box),
      fill: "#271922",
      "stroke-linecap": "round",
    })
    .children(
      h.path.class(preview ? "first-hour" : "hour").attrs({
        d: "M50 56V23",
        stroke: "#271922",
        "stroke-width": "5.4",
        transform: `rotate(${minute / 2} 50 50)`,
      }),
      h.path.class(preview ? "first-minute" : "minute").attrs({
        d: "M50 58V12",
        stroke: "#932e27",
        "stroke-width": "3.8",
        transform: `rotate(${minute * 6} 50 50)`,
      }),
      !preview &&
        h.path.class("second").attrs({
          d: "M50 60V9M47 58H53",
          stroke: "#d84b27",
          "stroke-width": "1.5",
        }),
      h.circle.attrs({
        cx: "50",
        cy: "50",
        r: "4",
        fill: "#ffe4ab",
        stroke: "#271922",
        "stroke-width": "2.8",
      })
    );
}

function TargetLink(h: H, t: Target) {
  const pressed = t.pressed ? "true" : "false";
  const hit = t.href
    ? h.a.attrs({ href: t.href, draggable: "false" })
    : h.button
        .attr("type", "button")
        .attr("aria-pressed", t.pressed === undefined ? undefined : pressed)
        .on("click", t.message ?? Message.Touched({ object: "reset" }));
  const [x, y] = t.point ?? [0.5, 0];
  return hit
    .key(t.id)
    .class("hit", `hit-${t.id}`)
    .attrs({
      "aria-label": t.label,
      "data-target": t.id,
      style: placement(t.box),
    })
    .children(
      h.span
        .class("anchor", t.point ? "marked" : "plain")
        .style({ left: `${x * 100}%`, top: `${y * 100}%` })
        .attr("aria-hidden", "true")
        .children(h.span.class("pip"), h.span.class("hint").children(t.label))
    );
}

function Actor(h: H) {
  return h.div
    .class("plane", "actor")
    .children(
      Layer(h, "body"),
      Layer(h, "placket"),
      Layer(h, "pocket"),
      h.div
        .class("plane", "neck")
        .children(
          h.div
            .class("plane", "head")
            .children(
              Layer(h, "profile"),
              Layer(h, "portrait"),
              Layer(h, "features"),
              h.div
                .class("plane", "hairline")
                .children(
                  Layer(h, "tuft"),
                  Layer(h, "hair"),
                  Layer(h, "strands")
                )
            )
        )
    );
}

function Poster(h: H, layer: "studio" | "horizon") {
  return h.picture.class("poster", `poster-${layer}`).children(
    h.source.attrs({
      media: "(max-aspect-ratio: 3/4)",
      type: "image/avif",
      srcset: art(`${layer}-small.avif`),
    }),
    h.source.attrs({
      media: "(max-aspect-ratio: 3/4)",
      srcset: art(`${layer}-small.webp`),
    }),
    h.img.attrs({
      alt:
        layer === "studio"
          ? "Nabil at his desk with a sleeping cat, a wall of books and a window over the Indonesian coast."
          : "",
      src: art(`${layer}.webp`),
      srcset: `${art(`${layer}-mid.webp`)} 1420w, ${art(`${layer}.webp`)} 2120w`,
      sizes: "100vw",
      width: "2400",
      height: layer === "studio" ? "960" : "1320",
      fetchpriority: "high",
    })
  );
}

// A document opened directly needs only a single dimmed background.
// Keep it behind the sheet until the visitor first enters the room.
function Backdrop(h: H) {
  return h.picture.class("backdrop").children(
    h.source.attrs({ type: "image/avif", srcset: art("backdrop.avif") }),
    h.img.attrs({
      src: art("overview.webp"),
      alt: "",
      width: "536",
      height: "295",
      fetchpriority: "low",
    })
  );
}

function Arm(h: H, near: boolean) {
  return h.div
    .class("plane", "sleeves", near ? "near-arm" : "far-arm")
    .children(
      Layer(h, near ? "forearm" : "farForearm"),
      Layer(h, near ? "nearHand" : "farHand"),
      Layer(h, near ? "nearPalm" : "farPalm"),
      Layer(h, near ? "nearSleeve" : "farSleeve")
    );
}

export const Stage = (h: H, m: Model) =>
  h.div
    .key("room")
    .class("viewport")
    .attr("data-direct", m.studioEntry ? undefined : "")
    .attr("inert", m.route._tag === "Studio" && !m.dialog ? undefined : "")
    .children(
      h.canvas.class("surface").attr("aria-hidden", "true"),
      h.canvas.class("transit").attr("aria-hidden", "true"),
      h.div.class("world").children(
        h.div.class("lens").children(
          h.div
            .class("plane", "first-frame")
            .children(
              m.studioEntry &&
                h.div
                  .class("paint", "first-sky")
                  .attr("style", placement(shapes.sky)),
              m.studioEntry ? Poster(h, "horizon") : Backdrop(h),
              m.studioEntry && Poster(h, "studio"),
              m.studioEntry && Hands(h, m.climate.minute, true),
              h.div.class("plane", "first-shade")
            ),
          h.div
            .class("planes")
            .attr("aria-hidden", "true")
            .children(
              h.div.class("plane", "vista").children(
                Layer(h, "sky"),
                h.div
                  .class("paint", "morning")
                  .attr("style", placement(opening)),
                h.div
                  .class("paint", "midday")
                  .attr("style", placement(opening)),
                Layer(h, "night"),
                h.div
                  .class("paint", "overcast")
                  .attr("style", placement(opening)),
                Layer(h, "sun"),
                Layer(h, "clouds"),
                Layer(h, "water"),
                h.div
                  .class("paint", "lagoon")
                  .attr("style", placement(shapes.water)),
                Layer(h, "glints"),
                h.canvas.class("ripples").attrs({
                  style: placement([998, 420, 993, 242]),
                  width: "993",
                  height: "242",
                }),
                Layer(h, "islands"),
                Layer(h, "beach"),
                Layer(h, "skiff"),
                h.div
                  .class("plane", "palm-tree")
                  .children(
                    Layer(h, "palm"),
                    Layer(h, "fronds"),
                    Layer(h, "fan")
                  ),
                h.canvas.class("weather").attrs({
                  style: placement([998, 8, 993, 657]),
                  width: "993",
                  height: "657",
                })
              ),
              h.div
                .class("plane", "architecture")
                .children(
                  h.div
                    .class("plane", "fixtures")
                    .children(
                      Layer(h, "room"),
                      Layer(h, "bookcase"),
                      Layer(h, "spines"),
                      Layer(h, "board"),
                      Layer(h, "clock")
                    ),
                  Layer(h, "curtain"),
                  Hands(h, m.climate.minute),
                  Layer(h, "ivy"),
                  Layer(h, "trail"),
                  Layer(h, "tendrils")
                ),
              h.div.class("plane", "rig").children(
                h.div
                  .class("plane", "stride")
                  .children(
                    h.div
                      .class("plane", "hips")
                      .children(
                        h.div
                          .class("plane", "far-step")
                          .children(Layer(h, "farCalf"), Layer(h, "farLeg")),
                        h.div
                          .class("plane", "near-step")
                          .children(Layer(h, "nearCalf"), Layer(h, "nearLeg"))
                      )
                  ),
                Layer(h, "bed"),
                Layer(h, "pillows"),
                Layer(h, "cushion"),
                Layer(h, "seat"),
                Actor(h),
                Layer(h, "lip"),
                Layer(h, "restHand"),
                Layer(h, "tucked"),
                Layer(h, "duvet"),
                Layer(h, "lamp"),
                h.div
                  .class("plane", "desk")
                  .children(
                    h.div
                      .class("plane", "equipment")
                      .children(
                        Layer(h, "table"),
                        Layer(h, "display"),
                        Layer(h, "laptop"),
                        Layer(h, "boom"),
                        Layer(h, "microphone"),
                        Layer(h, "keyboard")
                      ),
                    Layer(h, "shadow")
                  ),
                Arm(h, false),
                Arm(h, true),
                h.div.class("plane", "collar").children(Layer(h, "cans")),
                h.div.class("plane", "props").children(
                  Layer(h, "cup"),
                  Layer(h, "notes"),
                  Layer(h, "envelope"),
                  Layer(h, "tail"),
                  Layer(h, "cat"),
                  h.div
                    .class("plane", "feline")
                    .children(
                      Layer(h, "leftEar"),
                      Layer(h, "rightEar"),
                      Layer(h, "catHead"),
                      Layer(h, "catAwake")
                    ),
                  h.div
                    .class("steam")
                    .attr("style", placement([377, 692, 127, 175]))
                    .children(h.i(), h.i(), h.i())
                )
              ),
              h.div
                .class("plane", "lighting")
                .children(
                  h.div
                    .class("plane", "exposure")
                    .children(
                      h.div.class("plane", "light"),
                      h.div.class("plane", "lamplight")
                    ),
                  Layer(h, "bulb"),
                  Layer(h, "rays")
                ),
              Layer(h, "foliage"),
              Layer(h, "leaves")
            ),
          h.section
            .class("targets")
            .attr("aria-label", "Explore the room")
            .children(targets(m).map((target) => TargetLink(h, target)))
        )
      )
    );
