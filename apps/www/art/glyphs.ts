import Add01 from "@hugeicons/core-free-icons/Add01Icon";
import ArrowDown01 from "@hugeicons/core-free-icons/ArrowDown01Icon";
import ArrowLeft02 from "@hugeicons/core-free-icons/ArrowLeft02Icon";
import ArrowRight02 from "@hugeicons/core-free-icons/ArrowRight02Icon";
import ArrowUp01 from "@hugeicons/core-free-icons/ArrowUp01Icon";
import ArrowUpRight01 from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import Book02 from "@hugeicons/core-free-icons/Book02Icon";
import Bulb from "@hugeicons/core-free-icons/BulbIcon";
import Calendar01 from "@hugeicons/core-free-icons/Calendar01Icon";
import Camera01 from "@hugeicons/core-free-icons/Camera01Icon";
import Cancel01 from "@hugeicons/core-free-icons/Cancel01Icon";
import Cloud from "@hugeicons/core-free-icons/CloudIcon";
import CloudLightning from "@hugeicons/core-free-icons/CloudLightningIcon";
import CloudRain from "@hugeicons/core-free-icons/CloudRainIcon";
import CloudSnow from "@hugeicons/core-free-icons/CloudSnowIcon";
import Compass from "@hugeicons/core-free-icons/CompassIcon";
import Copy01 from "@hugeicons/core-free-icons/Copy01Icon";
import FullScreen from "@hugeicons/core-free-icons/FullScreenIcon";
import Hand from "@hugeicons/core-free-icons/HandIcon";
import Home03 from "@hugeicons/core-free-icons/Home03Icon";
import Location03 from "@hugeicons/core-free-icons/Location03Icon";
import Mail01 from "@hugeicons/core-free-icons/Mail01Icon";
import Minimize from "@hugeicons/core-free-icons/MinimizeIcon";
import Minus from "@hugeicons/core-free-icons/MinusIcon";
import Moon01 from "@hugeicons/core-free-icons/Moon01Icon";
import MouseScroll01 from "@hugeicons/core-free-icons/MouseScroll01Icon";
import MusicNote from "@hugeicons/core-free-icons/MusicNote02Icon";
import Pause from "@hugeicons/core-free-icons/PauseIcon";
import Play from "@hugeicons/core-free-icons/PlayIcon";
import Refresh from "@hugeicons/core-free-icons/RefreshIcon";
import Sleeping from "@hugeicons/core-free-icons/SleepingIcon";
import Sun01 from "@hugeicons/core-free-icons/Sun01Icon";
import Sunset from "@hugeicons/core-free-icons/SunsetIcon";
import Tick01 from "@hugeicons/core-free-icons/Tick01Icon";
import VolumeHigh from "@hugeicons/core-free-icons/VolumeHighIcon";
import type { HtmlTagDescriptor } from "vite";

const icons = {
  mail: Mail01,
  story: Book02,
  outside: ArrowUpRight01,
  back: ArrowLeft02,
  next: ArrowRight02,
  close: Cancel01,
  up: ArrowUp01,
  down: ArrowDown01,
  more: Add01,
  less: Minus,
  music: MusicNote,
  sound: VolumeHigh,
  pause: Pause,
  play: Play,
  expand: FullScreen,
  shrink: Minimize,
  home: Home03,
  drag: Hand,
  scroll: MouseScroll01,
  reset: Refresh,
  compass: Compass,
  sun: Sun01,
  sunset: Sunset,
  moon: Moon01,
  cloud: Cloud,
  rain: CloudRain,
  storm: CloudLightning,
  snow: CloudSnow,
  lamp: Bulb,
  calendar: Calendar01,
  camera: Camera01,
  pin: Location03,
  copy: Copy01,
  check: Tick01,
  sleep: Sleeping,
};

export type IconName = keyof typeof icons;

const capitals = /[A-Z]/gu;
const svgAttributes = (data: Readonly<Record<string, string | number>>) =>
  Object.fromEntries(
    Object.entries(data)
      .filter(([name]) => name !== "key")
      .map(([name, value]) => [
        name.replace(capitals, (c) => `-${c.toLowerCase()}`),
        String(value),
      ])
  );

// Embed the paths once in the document. Local fragments paint immediately,
// including the first time a drawer opens, without client-side SVG parsing.
export function glyphs(): HtmlTagDescriptor {
  return {
    tag: "svg",
    attrs: { "aria-hidden": "true", class: "glyphs", width: "0", height: "0" },
    children: Object.entries(icons).map(([name, paths]) => ({
      tag: "symbol",
      attrs: { id: `glyph-${name}`, viewBox: "0 0 24 24" },
      children: paths.map(([tag, data]) => ({
        tag,
        attrs: svgAttributes(data),
      })),
    })),
    injectTo: "body-prepend",
  };
}
