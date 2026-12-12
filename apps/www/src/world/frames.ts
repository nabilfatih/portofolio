// Input can start or reverse at any time. Publish one coherent frame, with
// the pose, the lens and its hit targets updated before sampling any pixels.
export function studioFrames(signal: AbortSignal) {
  let id: number | undefined;
  function channel() {
    let pending: FrameRequestCallback | undefined;
    return {
      get scheduled() {
        return pending !== undefined;
      },
      request(callback: FrameRequestCallback) {
        if (signal.aborted) {
          return;
        }
        pending = callback;
        id ??= requestAnimationFrame(present);
      },
      cancel() {
        pending = undefined;
      },
      advance(time: number) {
        const callback = pending;
        pending = undefined;
        callback?.(time);
      },
    };
  }
  const lens = channel();
  const coast = channel();
  const pose = channel();
  const weather = channel();
  const surface = channel();

  function present(time: number) {
    id = undefined;
    lens.advance(time);
    coast.advance(time);
    pose.advance(time);
    weather.advance(time);
    surface.advance(time);
  }

  signal.addEventListener(
    "abort",
    () => {
      if (id !== undefined) {
        cancelAnimationFrame(id);
      }
    },
    { once: true }
  );
  return { lens, coast, pose, weather, surface };
}

export type StudioFrames = ReturnType<typeof studioFrames>;
export type Frame = Pick<
  StudioFrames["surface"],
  "request" | "cancel" | "scheduled"
>;
