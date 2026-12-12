import type { Html } from "effect/ui/html";
import type { IconName } from "#www/art/icons";
import { art } from "#www/src/images";

export type { IconName } from "#www/art/icons";

export const Icon = <M>(h: Html.H<M>, name: IconName, size = 20) =>
  h.svg
    .class("icon", `i-${name}`)
    .attrs({
      "aria-hidden": "true",
      viewBox: "0 0 24 24",
      width: String(size),
      height: String(size),
      fill: "none",
    })
    .children(h.use.attr("href", `${art("icons.svg")}#${name}`));
