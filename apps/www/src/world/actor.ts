import type { Model } from "#www/src/state";
import { expressions } from "#www/src/state";
import { find, paint } from "./elements.ts";
import { clamp } from "./weather.ts";

export function actor(root: HTMLElement) {
  const eyes = paint(root, "features");
  const head = find(root, ".head");
  const hair = find(root, ".hairline");
  const catFace = find(root, ".feline");
  const sleepy = paint(root, "catHead");
  const awake = paint(root, "catAwake");
  const tail = paint(root, "tail");
  let gaze = 0;
  let pitch = 0;
  let pose: Model["expression"] = "Smile";
  let blink = false;
  let sleeping = false;
  let still = false;
  let walking = false;
  let focus = false;
  let activeCat = false;

  function direction() {
    if (walking) {
      return { row: 0, column: 6, lean: 3.9, nod: 2 };
    }
    if (focus || pose === "Focus") {
      return { row: 3, column: 0, lean: -4, nod: 3 };
    }
    return {
      row: expressions.literals.indexOf(pose),
      column: 3 + Math.round(gaze * 3),
      lean: gaze * 2.7,
      nod: pitch,
    };
  }
  function draw() {
    const target = direction();
    const row = sleeping || blink ? 4 : target.row;
    eyes.style.backgroundPosition = `${(target.column * 100) / 6}% ${row * 25}%`;
    const lean = still || sleeping ? 0 : target.lean;
    const nod = still || sleeping ? 0 : target.nod;
    head.style.transform = `translate3d(${lean / 9}%,${nod / 6.5}%,0) rotate(${lean}deg)`;
    hair.style.transform = `translate(${lean * 0.064}%,${nod * 0.18}%) rotate(${lean * -0.32}deg)`;
  }
  function update(m: Model, reduced: boolean) {
    pose = m.expression;
    still = reduced;
    if (still) {
      blink = false;
      gaze = 0;
      pitch = 0;
      focus = false;
    }
    if (m.catAwake !== activeCat) {
      activeCat = m.catAwake;
      catFace.style.translate = activeCat ? "0.15% -1.6%" : "none";
      awake.style.opacity = activeCat ? "1" : "0";
      sleepy.style.opacity = activeCat ? "0" : "1";
      tail.style.rotate = activeCat ? "-8deg" : "0deg";
    }
    draw();
  }
  return {
    update,
    look: (x: number, y: number) => {
      if (still || sleeping || walking) {
        return;
      }
      gaze = clamp(x * 1.65, -1, 1);
      pitch = clamp(y, -1, 1);
      draw();
    },
    rest: (t: number) => {
      const closed = t > 0.85;
      const moving = t > 0.11 && t < 0.86;
      if (sleeping !== closed || walking !== moving) {
        sleeping = closed;
        walking = moving;
        draw();
      }
    },
    blink: (value: boolean) => {
      blink = value;
      draw();
    },
    type: (value: boolean) => {
      focus = value;
      draw();
    },
  };
}
