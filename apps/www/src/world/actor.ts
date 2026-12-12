import type { Random } from "effect";
import type { Model } from "#www/src/state";
import { expressions, faceColumns, faceRows } from "#www/src/state";
import { find, paint } from "./elements.ts";
import { clamp, smooth } from "./weather.ts";

const centre = (faceColumns.length - 1) / 2;

export function actor(root: HTMLElement, random: Random.Random) {
  const eyes = paint(root, "features");
  const head = find(root, ".head");
  const shoulders = [find(root, ".actor"), find(root, ".collar")];
  const hair = find(root, ".hairline");
  const catFace = find(root, ".feline");
  const sleepy = paint(root, "catHead");
  const awake = paint(root, "catAwake");
  const tail = paint(root, "tail");
  let gaze = 0;
  let pitch = 0;
  let pose: Model["expression"] = "Smile";
  let blink = 0;
  let drowsy = false;
  let sleeping = false;
  let still = false;
  let walking = false;
  let strideGaze = 0;
  let focus = false;
  let activeCat = false;
  let attending = false;
  let eyeTimer = 0;
  let lastPointer = 0;

  function eyeLine() {
    if (walking) {
      return {
        row: expressions.literals.indexOf(pose),
        column: centre + strideGaze,
        lean: 0.23 * strideGaze,
        nod: 1.4,
      };
    }
    if (focus || pose === "Focus") {
      return { row: 3, column: 1, lean: -1.5, nod: 2 };
    }
    return {
      row: expressions.literals.indexOf(pose),
      column: centre + Math.round(gaze * (centre - 1)),
      lean: gaze * 1.25,
      nod: pitch,
    };
  }
  function draw() {
    const target = eyeLine();
    let { row } = target;
    if (sleeping) {
      row = faceRows.indexOf("Asleep");
    } else if (drowsy || blink === 1) {
      row = faceRows.indexOf("Drowsy");
    } else if (blink === 2) {
      row = faceRows.indexOf("Blink");
    }
    eyes.style.backgroundPosition = `${(target.column * 100) / (faceColumns.length - 1)}% ${(row * 100) / (faceRows.length - 1)}%`;
    const lean = still || sleeping ? 0 : target.lean;
    const nod = still || sleeping ? 0 : target.nod;
    head.style.transform = `translate3d(${lean / 24}%,${nod / 6.5}%,0) rotate(${lean}deg)`;
    hair.style.transform = `translate(${lean * 0.064}%,${nod * 0.18}%) rotate(${lean * -0.32}deg)`;
  }
  // Keep the palms planted. A glance at the screen carries only a small
  // amount of the shoulder line, with a much longer settle than the eyes.
  function shift(weight: number) {
    for (const layer of shoulders) {
      layer.style.translate = `${weight * 0.12}% ${weight * -0.14}%`;
      layer.style.rotate = `${weight * 0.55}deg`;
    }
  }

  function reopen() {
    blink = 0;
    if (performance.now() - lastPointer > 3900 && !walking && !sleeping) {
      const choice = random.nextDoubleUnsafe();
      if (choice < 0.53) {
        gaze = -0.84;
        pitch = 1.8 + random.nextDoubleUnsafe();
      } else {
        gaze = choice > 0.78 ? 0.76 : 0;
        pitch = -0.9 + random.nextDoubleUnsafe() * 1.8;
      }
    }
    if (!(walking || sleeping)) {
      shift(gaze * 0.73 + random.nextDoubleUnsafe() * 0.68 - 0.34);
    }
    draw();
    nextBlink();
  }
  function halfOpen() {
    blink = 1;
    draw();
    eyeTimer = window.setTimeout(reopen, 48);
  }
  function shut() {
    blink = 2;
    draw();
    eyeTimer = window.setTimeout(halfOpen, 52 + random.nextDoubleUnsafe() * 38);
  }
  function nextBlink() {
    // Look away briefly between tasks. A moving pointer always takes priority.
    eyeTimer = window.setTimeout(
      () => {
        blink = 1;
        draw();
        eyeTimer = window.setTimeout(shut, 38);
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
    shift(0);
    blink = 0;
    gaze = 0;
    pitch = 0;
    draw();
  }
  function update(m: Model, reduced: boolean) {
    pose = m.expression;
    still = reduced;
    if (still) {
      blink = 0;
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
    rest: (t: number, direction: number) => {
      const closed = t > 0.928 - 0.031 * direction;
      const turn =
        smooth((t - 0.024) / 0.218) * (1 - smooth((t - 0.534) / 0.171));
      const glance = Math.round(centre * direction * turn);
      const moving = t > 0.02 && !closed;
      const lowering = !closed && t > 0.874 - 0.011 * direction;
      if (
        sleeping !== closed ||
        drowsy !== lowering ||
        walking !== moving ||
        strideGaze !== glance
      ) {
        drowsy = lowering;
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
