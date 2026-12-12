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
import Pause from "@hugeicons/core-free-icons/PauseIcon";
import Play from "@hugeicons/core-free-icons/PlayIcon";
import Refresh from "@hugeicons/core-free-icons/RefreshIcon";
import Sleeping from "@hugeicons/core-free-icons/SleepingIcon";
import Sun01 from "@hugeicons/core-free-icons/Sun01Icon";
import Sunset from "@hugeicons/core-free-icons/SunsetIcon";
import Tick01 from "@hugeicons/core-free-icons/Tick01Icon";
import VolumeHigh from "@hugeicons/core-free-icons/VolumeHighIcon";
import VolumeOff from "@hugeicons/core-free-icons/VolumeOffIcon";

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
  mute: VolumeOff,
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

export function symbols() {
  const bank = Object.entries(icons)
    .map(([name, nodes]) => {
      const children = nodes
        .map(([tag, attr]) => {
          const attrs = Object.entries(attr)
            .filter(([key]) => key !== "key")
            .map(
              ([k, v]) =>
                `${k.replace(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`)}="${v}"`
            )
            .join(" ");
          return `<${tag} ${attrs}/>`;
        })
        .join("");
      return `<symbol id="${name}" viewBox="0 0 24 24" fill="none">${children}</symbol>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg">${bank}</svg>`;
}
