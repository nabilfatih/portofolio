import { Clock, Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { Message, Model } from "#www/src/state";
import { actor } from "./actor.ts";
import { atmosphere } from "./air.ts";
import { pageCamera, viewfinder, views } from "./camera.ts";
import { develop, find, paint } from "./elements.ts";
import type { Send } from "./gestures.ts";
import { controls } from "./gestures.ts";
import { bedMotion, sleepingCamera } from "./rest.ts";
import { soundscape } from "./sound.ts";

function utilities(root: HTMLElement, send: Send, signal: AbortSignal) {
  const status = find(root, ".status");
  function notify(message: string) {
    status.textContent = message;
    status.getAnimations().forEach((animation) => animation.cancel());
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
  root.toggleAttribute("data-fullscreen", document.fullscreenEnabled);
  root.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof Element)) {
        return;
      }
      const copy = event.target.closest<HTMLElement>("[data-copy]");
      if (copy?.dataset.copy) {
        const text = copy.dataset.copy;
        if (navigator.clipboard) {
          navigator.clipboard
            .writeText(text)
            .then(() => {
              notify("Email copied");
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
}

function direct(
  root: HTMLElement,
  initial: Model,
  send: Send,
  signal: AbortSignal
) {
  const stage = find(root, ".viewport");
  const camera = viewfinder(root, stage);
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const character = actor(root);
  const sound = soundscape(() => send(Message.BlockedAudio()));
  const air = atmosphere(root, sound.thunder);
  let state = initial;
  let ready = false;
  let following = false;
  let reduced = preference.matches;
  let blinking = 0;
  let typing = 0;

  const sleep = bedMotion(root, (progress) => {
    character.rest(progress);
    if (following) {
      camera.go(sleepingCamera(progress, camera.aspect()), reduced, true);
    }
    root.toggleAttribute("data-walking", progress > 0 && progress < 1);
  });

  function animate(element: HTMLElement, frames: Keyframe[], duration: number) {
    if (reduced) {
      return;
    }
    element
      .getAnimations()
      .filter((a) => a.id === "feedback")
      .forEach((a) => a.cancel());
    element.animate(frames, {
      duration,
      easing: "cubic-bezier(0.23,1,0.32,1)",
      id: "feedback",
    });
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
          paint(root, "cup"),
          [
            { transform: "none" },
            { transform: "translateY(-5%) rotate(-4deg)", offset: 0.33 },
            { transform: "none" },
          ],
          650
        );
        animate(
          find(root, ".steam"),
          [
            { opacity: 1 },
            { opacity: 1, transform: "translateY(-22%) scale(1.38)" },
            { opacity: 0 },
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
          1100
        );
        break;
      case "curtain":
        animate(
          paint(root, "curtain"),
          [{ translate: "0" }, { translate: "-10% 1%" }, { translate: "0" }],
          1800
        );
        break;
      case "ship":
        animate(
          paint(root, "skiff"),
          [{ translate: "0" }, { translate: "98% 7%" }, { translate: "0" }],
          4700
        );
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
  function blink(delay: number) {
    clearTimeout(blinking);
    if (
      reduced ||
      state.sleeping ||
      document.hidden ||
      state.route._tag !== "Studio"
    ) {
      return;
    }
    blinking = window.setTimeout(() => {
      character.blink(true);
      blinking = window.setTimeout(() => {
        character.blink(false);
        blink(delay === 4670 ? 3220 : 4670);
      }, 122);
    }, delay);
  }
  function play() {
    reduced = preference.matches || state.paused;
    const active = state.route._tag === "Studio" && !document.hidden;
    root.toggleAttribute("data-still", reduced || !active);
    camera.reduce(reduced);
    character.update(state, reduced);
    character.blink(false);
    blink(3890);
    air.change(state.climate, ready && !reduced && active);
    sound.set(state.sound && !document.hidden, state.climate.weather);
  }
  function framePage(instant = false) {
    following = false;
    const tag = state.route._tag;
    if (tag !== "Studio") {
      camera.go(pageCamera(tag), instant);
    } else if (state.clock) {
      camera.go(views.window, instant);
    } else if (state.sleeping) {
      camera.go(sleepingCamera(1, camera.aspect()), instant);
    } else {
      camera.reset();
    }
  }

  controls({
    stage,
    read: () => state,
    send,
    camera,
    signal,
    gaze: (x, y) => {
      character.look(x, y);
    },
  });
  const stopFollowing = () => {
    following = false;
  };
  stage.addEventListener("pointerdown", stopFollowing, { signal });
  stage.addEventListener("wheel", stopFollowing, { passive: true, signal });
  root.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof Element)) {
        return;
      }
      if (event.target.closest("[data-audio],.hit-mic") && !state.sound) {
        sound.unlock();
      }
      if (state.clock && !event.target.closest(".clock-box")) {
        send(Message.ClosedClock());
      } else if (state.help && !event.target.closest(".guide,.explore")) {
        send(Message.ToggledHelp());
      }
    },
    { signal, capture: true }
  );
  preference.addEventListener("change", play, { signal });
  document.addEventListener("visibilitychange", play, { signal });
  utilities(root, send, signal);
  develop(root, signal, () => {
    ready = true;
    play();
  });
  framePage(true);
  play();

  return {
    change: (model: Model) => {
      const previous = state;
      state = model;
      if (
        model.route._tag !== previous.route._tag ||
        model.clock !== previous.clock
      ) {
        framePage();
      }
      if (model.interaction !== previous.interaction) {
        interact(model.object);
      }
      if (model.sleeping !== previous.sleeping) {
        following = true;
        sleep.move(model.sleeping, reduced || !ready);
      }
      if (model.catAwake !== previous.catAwake) {
        sound.note(model.catAwake ? 349 : 247, 0.56);
      }
      if (previous.paused !== model.paused && model.paused) {
        sleep.move(model.sleeping, true);
      }
      if (previous.clock !== model.clock) {
        const selector = model.clock ? "#time" : ".clock-toggle";
        root
          .querySelector<HTMLElement>(selector)
          ?.focus({ preventScroll: true });
      }
      if (
        previous.route._tag !== model.route._tag &&
        model.route._tag !== "Studio"
      ) {
        root
          .querySelector<HTMLElement>("#page")
          ?.focus({ preventScroll: true });
      }
      play();
    },
    close: () => {
      clearTimeout(blinking);
      clearTimeout(typing);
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
        const studio = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const controller = new AbortController();
            const scene = direct(node, model, send, controller.signal);
            return { scene, controller };
          }),
          (resource) =>
            Effect.sync(() => {
              resource.controller.abort();
              resource.scene.close();
            })
        );
        const now = yield* Clock.currentTimeMillis;
        send(
          Message.SetToday({
            date: new Intl.DateTimeFormat("sv-SE").format(now),
          })
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => studio.scene.change(next.model))
        ).pipe(Effect.forkScoped);
      })
    )
);
