import type { Random } from "effect";
import type { Model } from "#www/src/state";
import { expressions } from "#www/src/state";
import { find, paint } from "./elements.ts";
import { clamp, smooth } from "./weather.ts";

export function actor(root: HTMLElement, random: Random.Random) {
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
  let strideGaze = 0;
  let focus = false;
  let activeCat = false;
  let attending = false;
  let eyeTimer = 0;
  let lastPointer = 0;

  function direction() {
    if (walking) {
      return {
        row: 0,
        column: 3 + strideGaze,
        lean: 0.38 * strideGaze,
        nod: 1.4,
      };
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
  function reopen() {
    blink = false;
    if (performance.now() - lastPointer > 3900 && !walking && !sleeping) {
      const choice = random.nextDoubleUnsafe();
      if (choice < 0.53) {
        gaze = -0.84;
        pitch = 1.8;
      } else {
        gaze = choice > 0.78 ? 0.76 : 0;
        pitch = 0;
      }
    }
    draw();
    nextBlink();
  }
  function nextBlink() {
    // Look away briefly between tasks. A moving pointer always takes priority.
    eyeTimer = window.setTimeout(
      () => {
        blink = true;
        draw();
        eyeTimer = window.setTimeout(
          reopen,
          94 + random.nextDoubleUnsafe() * 43
        );
      },
      2490 + random.nextDoubleUnsafe() * 2780
    );
  }
  function attention(enabled: boolean) {
    if (attending === enabled) {
      return;
    }
    attending = enabled;
    if (enabled) {
      nextBlink();
      return;
    }
    clearTimeout(eyeTimer);
    blink = false;
    gaze = 0;
    pitch = 0;
    draw();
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
    attention,
    look: (x: number, y: number) => {
      if (still || sleeping || walking) {
        return;
      }
      lastPointer = performance.now();
      gaze = clamp(x * 1.65, -1, 1);
      pitch = clamp(y, -1, 1);
      draw();
    },
    rest: (t: number, goingToBed: boolean) => {
      const closed = t > (goingToBed ? 0.864 : 0.91);
      const turn =
        smooth((t - 0.032) / 0.07) * (1 - smooth((t - 0.61) / 0.203));
      const glance = Math.round((goingToBed ? 3 : -3) * turn);
      const moving = t > 0.035 && t < 0.86;
      if (sleeping !== closed || walking !== moving || strideGaze !== glance) {
        sleeping = closed;
        walking = moving;
        strideGaze = glance;
        draw();
      }
    },
    type: (value: boolean) => {
      focus = value;
      draw();
    },
  };
}
