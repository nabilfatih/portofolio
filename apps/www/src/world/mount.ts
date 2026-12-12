import { Clock, Effect, Latch, Queue, Random, Stream } from "effect";
import { Mount } from "effect/ui";
import { Message, Model } from "#www/src/state";
import { actor } from "./actor.ts";
import { atmosphere } from "./air.ts";
import {
  interpolate,
  pageCamera,
  viewfinder,
  weatherCamera,
} from "./camera.ts";
import { develop, find, paint } from "./elements.ts";
import type { Send } from "./gestures.ts";
import { controls } from "./gestures.ts";
import { syncClock, syncForecast } from "./local.ts";
import { bedMotion, sleepingCamera } from "./rest.ts";
import { soundscape } from "./sound.ts";
import { smooth } from "./weather.ts";

function utilities(root: HTMLElement, send: Send, signal: AbortSignal) {
  const status = find(root, ".status");
  let copyTimer = 0;
  signal.addEventListener("abort", () => clearTimeout(copyTimer), {
    once: true,
  });
  function notify(message: string) {
    status.textContent = message;
    for (const animation of status.getAnimations()) {
      animation.cancel();
    }
    status.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
      { duration: 2100 }
    );
  }

  document.addEventListener(
    "fullscreenchange",
    () => {
      send(
        Message.ChangedFullscreen({
          active: document.fullscreenElement !== null,
        })
      );
    },
    { signal }
  );
  if (!document.fullscreenEnabled) {
    send(Message.ChangedFullscreen({ active: null }));
  }
  root.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof Element)) {
        return;
      }
      if (event.target.closest("[data-print]")) {
        window.print();
        return;
      }
      const copy = event.target.closest<HTMLElement>("[data-copy]");
      if (copy?.dataset.copy) {
        const text = copy.dataset.copy;
        if (navigator.clipboard) {
          navigator.clipboard
            .writeText(text)
            .then(() => {
              if (signal.aborted) {
                return;
              }
              notify("Email copied");
              copy.setAttribute("data-copied", "");
              clearTimeout(copyTimer);
              copyTimer = window.setTimeout(
                () => copy.removeAttribute("data-copied"),
                1800
              );
            })
            .catch(() => notify(text));
        } else {
          notify(text);
        }
      }
      if (event.target.closest("[data-expand]") && document.fullscreenEnabled) {
        const action = document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen();
        action.catch(() => notify("Full screen unavailable"));
      }
    },
    { signal }
  );
  return notify;
}

function dialogFocus(current: Model, previous: Model) {
  if (current.dialog === "Clock") {
    return "#time";
  }
  if (current.dialog === "Guide") {
    return ".guide button";
  }
  if (previous.dialog === "Clock") {
    return ".clock-toggle";
  }
  return current.sleeping ? ".wake" : ".explore";
}

function direct(
  root: HTMLElement,
  initial: Model,
  random: Random.Random,
  clock: Clock.Clock,
  send: Send,
  signal: AbortSignal
) {
  const stage = find(root, ".viewport");
  const camera = viewfinder(root, stage);
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const character = actor(root, random);
  const seconds = root
    .querySelector(".dial .second")
    ?.animate([{ rotate: "0deg" }, { rotate: "360deg" }], {
      id: "wall-clock",
      duration: 60_000,
      iterations: Number.POSITIVE_INFINITY,
    });
  const notify = utilities(root, send, signal);
  const sound = soundscape(() => {
    if (!signal.aborted) {
      notify("Sound is unavailable in this browser");
      send(Message.BlockedAudio());
    }
  });
  const air = atmosphere(root, sound.thunder);
  let state = initial;
  let ready = false;
  let following = false;
  let entry = camera.view();
  let cursor = 0;
  let from = 0;
  let reduced = preference.matches;
  let typing = 0;

  const sleep = bedMotion(root, (progress, direction) => {
    cursor = progress;
    character.rest(progress, direction);
    if (following) {
      const destination = sleepingCamera(progress, camera.aspect(), direction);
      // Follow the same instant as the body. A second spring here would
      // lag one frame behind at every step and drift on a busy device.
      const distance = state.sleeping ? 1 - from : from;
      const approach = Math.min(0.186, distance);
      const amount = approach
        ? smooth(Math.abs(progress - from) / approach)
        : 1;
      camera.go(interpolate(entry, destination, amount), true);
    }
    root.toggleAttribute("data-walking", progress > 0 && progress < 1);
  });

  const feedback = new Map<HTMLElement, Animation>();
  function animate(
    element: HTMLElement,
    frames: Keyframe[],
    duration: number,
    composite: CompositeOperation = "replace"
  ) {
    if (reduced) {
      return;
    }
    // A second touch turns the object around at its current position.
    const active = feedback.get(element);
    if (active && active.playState !== "finished") {
      active.reverse();
      return;
    }
    const effect = element.animate(
      frames.map((key) => ({ easing: "ease-in-out", ...key })),
      { duration, composite, id: "feedback" }
    );
    feedback.set(element, effect);
    effect.onfinish = () => {
      if (feedback.get(element) === effect) {
        feedback.delete(element);
      }
    };
  }

  function interact(item: Model["object"]) {
    switch (item) {
      case "keys":
        if (!state.sleeping) {
          character.type(true);
          root.setAttribute("data-typing", "");
          clearTimeout(typing);
          typing = window.setTimeout(() => {
            character.type(false);
            root.removeAttribute("data-typing");
          }, 1250);
          sound.note(410, 0.08);
        }
        break;
      case "cup":
        animate(
          find(root, ".steam"),
          [
            { opacity: 0.54, transform: "none" },
            { opacity: 1, transform: "scale(1.47)", offset: 0.28 },
            { opacity: 0.54, transform: "none" },
          ],
          1750
        );
        sound.note(823, 0.36);
        break;
      case "leaves":
        animate(
          paint(root, "foliage"),
          [
            { rotate: "0deg" },
            { rotate: "-2deg" },
            { rotate: "1deg" },
            { rotate: "0deg" },
          ],
          1100,
          "add"
        );
        break;
      case "curtain":
        animate(
          paint(root, "curtain"),
          [
            { rotate: "0deg" },
            { rotate: "4deg", offset: 0.33 },
            { rotate: "0deg" },
          ],
          1800,
          "add"
        );
        break;
      case "ship":
        for (const node of [paint(root, "skiff"), find(root, ".hit-ship")]) {
          animate(
            node,
            [{ translate: "0" }, { translate: "98% 7%" }, { translate: "0" }],
            4700,
            "add"
          );
        }
        break;
      case "chair":
        animate(
          paint(root, "seat"),
          [
            { rotate: "0deg" },
            { rotate: "3deg" },
            { rotate: "-2deg" },
            { rotate: "0deg" },
          ],
          790
        );
        break;
      case "closer":
        camera.zoom(1.33);
        break;
      case "wider":
        camera.zoom(0.75);
        break;
      case "reset":
        camera.reset();
        break;
      default:
        break;
    }
  }
  function respond(model: Model, previous: Model) {
    if (model.interaction !== previous.interaction) {
      interact(model.object);
    }
    if (model.catAwake !== previous.catAwake) {
      sound.note(model.catAwake ? 349 : 247, 0.56);
    }
  }
  function syncSeconds(active: boolean) {
    if (seconds) {
      if (state.climate.live && active && !reduced) {
        seconds.currentTime = clock.currentTimeMillisUnsafe() % 60_000;
        seconds.play();
      } else {
        seconds.pause();
        if (!state.climate.live) {
          seconds.currentTime = 0;
        }
      }
    }
  }
  function play() {
    reduced = preference.matches || state.paused;
    const active = state.route._tag === "Studio" && !document.hidden;
    root.toggleAttribute("data-still", reduced || !active);
    syncSeconds(active);
    for (const effect of feedback.values()) {
      if (!active || reduced) {
        effect.pause();
      } else if (effect.playState === "paused") {
        effect.play();
      }
    }
    camera.reduce(reduced);
    sleep.run(!(document.hidden || reduced));
    character.update(state, reduced);
    character.attention(ready && active && !reduced && !state.sleeping);
    air.change(state.climate, ready && !reduced && active);
    sound.set(state.sound && !document.hidden, state.climate.weather);
  }
  function framePage(instant = false) {
    following = false;
    const tag = state.route._tag;
    if (tag !== "Studio") {
      camera.go(pageCamera(tag), instant);
    } else if (state.dialog === "Clock") {
      camera.go(
        weatherCamera(stage.clientWidth, stage.clientHeight, state.climate),
        instant
      );
    } else if (state.sleeping) {
      camera.go(sleepingCamera(1, camera.aspect()), instant);
    } else {
      camera.reset();
    }
  }

  window.addEventListener(
    "resize",
    () => {
      if (
        (state.dialog === "Clock" || state.sleeping) &&
        !root.hasAttribute("data-walking")
      ) {
        framePage(true);
      }
    },
    { signal }
  );

  controls({
    stage,
    read: () => state,
    interrupt: () => {
      following = false;
    },
    send,
    camera,
    signal,
    gaze: (x, y) => {
      character.look(x, y);
    },
  });
  // Read the state before Effect UI handles this click. Otherwise the click
  // that opened a panel would also be interpreted as a click outside it.
  document.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof Element && root.contains(event.target))) {
        return;
      }
      if (
        event.target.closest("[data-audio],.hit-mic") &&
        !state.sound &&
        !sound.unlock()
      ) {
        event.stopPropagation();
        return;
      }
      // Both toggles replace the active dialog themselves. A second,
      // asynchronous dismissal here would close the newly opened one.
      if (state.dialog && !event.target.closest(".clock-box,.guide,.explore")) {
        send(Message.DismissedDialog());
      }
    },
    { signal, capture: true }
  );
  preference.addEventListener("change", play, { signal });
  document.addEventListener("visibilitychange", play, { signal });
  framePage(true);
  play();

  function focusControls(model: Model, previous: Model) {
    if (model.dialog !== previous.dialog && model.route._tag === "Studio") {
      const selector = dialogFocus(model, previous);
      root.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
    }
    if (model.clean === previous.clean) {
      return;
    }
    if (!model.clean) {
      root
        .querySelector<HTMLElement>(".explore")
        ?.focus({ preventScroll: true });
      return;
    }
    notify("Tap or press Esc to show controls");
    if (!(previous.dialog === "Guide" || model.sleeping)) {
      camera.reset();
    }
  }
  function focusAfterNavigation(model: Model, previous: Model) {
    focusControls(model, previous);
    const samePage = model.route._tag === previous.route._tag;
    const projectChanged =
      model.route._tag === "Project" &&
      previous.route._tag === "Project" &&
      model.route.params.project !== previous.route.params.project;
    if (samePage && !projectChanged) {
      return;
    }
    if (model.route._tag === "Studio") {
      root
        .querySelector<HTMLElement>(".main-nav a")
        ?.focus({ preventScroll: true });
      return;
    }
    const panel = root.querySelector<HTMLElement>("#page");
    if (panel) {
      panel.scrollTop = 0;
      panel.focus({ preventScroll: true });
    }
  }

  return {
    developed: () => {
      ready = true;
      if (state.sleeping) {
        sleep.move(true, reduced);
      }
      play();
    },
    change: (model: Model) => {
      const previous = state;
      state = model;
      if (
        model.route._tag !== previous.route._tag ||
        (model.dialog === "Clock") !== (previous.dialog === "Clock") ||
        (model.dialog === "Clock" &&
          (model.climate.minute !== previous.climate.minute ||
            model.climate.live !== previous.climate.live ||
            model.climate.forecast !== previous.climate.forecast))
      ) {
        framePage();
      }
      respond(model, previous);
      if (model.sleeping !== previous.sleeping) {
        following = true;
        entry = camera.view();
        from = cursor;
        if (ready) {
          sleep.move(model.sleeping, reduced);
        }
      }
      focusAfterNavigation(model, previous);
      play();
    },
    close: () => {
      character.attention(false);
      clearTimeout(typing);
      for (const effect of feedback.values()) {
        effect.cancel();
      }
      seconds?.cancel();
      camera.close();
      sleep.close();
      air.close();
      sound.close()?.catch(() => undefined);
    },
  };
}

export const Explore = Mount.makeStream(
  "ExploreStudio",
  { args: { model: Model } },
  (node: HTMLElement, { model }, changes) =>
    Stream.callback<Message>(
      Effect.fnUntraced(function* (queue) {
        const send: Send = (message) => {
          Queue.offerUnsafe(queue, message);
        };
        const random = yield* Random.Random;
        const clock = yield* Clock.Clock;
        const studio = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const controller = new AbortController();
            const scene = direct(
              node,
              model,
              random,
              clock,
              send,
              controller.signal
            );
            return { scene, controller };
          }),
          (resource) =>
            Effect.sync(() => {
              resource.controller.abort();
              resource.scene.close();
            })
        );
        // A shared deep link opens on the published document. Keep the
        // responsive room still until a visitor enters the studio.
        const entered = yield* Latch.make(model.route._tag === "Studio");
        yield* entered.await.pipe(
          Effect.andThen(() => develop(node, studio.controller.signal)),
          Effect.tap(() => Effect.sync(studio.scene.developed)),
          Effect.catchTag("LayerUnavailable", () =>
            Effect.sync(() => {
              node.setAttribute("data-static", "");
            })
          ),
          Effect.forkScoped
        );
        yield* syncClock(send).pipe(Effect.forkScoped);
        yield* entered.await.pipe(
          Effect.andThen(syncForecast(send)),
          Effect.forkScoped
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            if (next.model.route._tag === "Studio") {
              entered.openUnsafe();
            }
            studio.scene.change(next.model);
          })
        ).pipe(Effect.forkScoped);
      })
    )
);
