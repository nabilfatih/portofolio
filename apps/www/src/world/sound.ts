import { music } from "./music.ts";
import type { Sky } from "./weather.ts";

interface SilentContext extends AudioContext {
  readonly setSinkId: (id: string) => Promise<void>;
  readonly sinkId: { readonly type: "none" };
}

function isSilent(audio: AudioContext): audio is SilentContext {
  return (
    "setSinkId" in audio &&
    typeof audio.setSinkId === "function" &&
    "sinkId" in audio &&
    audio.sinkId !== null &&
    typeof audio.sinkId === "object" &&
    "type" in audio.sinkId &&
    audio.sinkId.type === "none"
  );
}

function openAudio(allowRouting: boolean) {
  // Opening the physical device synchronously can stall the first tap.
  // Start the graph silently when supported, then attach the system default.
  if (allowRouting && "setSinkId" in AudioContext.prototype) {
    try {
      const options = {
        latencyHint: "interactive",
        sinkId: { type: "none" },
      } as const;
      return new AudioContext(options);
    } catch {
      return new AudioContext();
    }
  }
  return new AudioContext();
}

/** Local, opt-in foley. No remote audio or microphone permission. */
export function soundscape(blocked: () => void) {
  let context: AudioContext | undefined;
  let waves: GainNode | undefined;
  let rain: GainNode | undefined;
  let volume: GainNode | undefined;
  let rumble: GainNode | undefined;
  let muting = 0;
  let routing = true;
  let requested = false;
  let sky: Sky = "Clear";
  let song: ReturnType<typeof music> | undefined;

  function resume(audio: AudioContext) {
    if (audio.state === "running" || audio.state === "closed") {
      return;
    }
    audio.resume().catch(() => {
      if (context === audio) {
        blocked();
      }
    });
  }

  // Reopen with the system default once. If a visitor muted during the
  // request, a late failure must not start another audio device.
  function recover(audio: AudioContext) {
    if (context !== audio) {
      return;
    }
    routing = false;
    context = undefined;
    clearTimeout(muting);
    song?.stop();
    audio.close().catch(() => undefined);
    if (requested) {
      controls.set(true, sky);
    }
  }

  function connect(): AudioContext {
    if (context) {
      return context;
    }
    const audio = openAudio(routing);
    context = audio;
    if (routing && isSilent(audio)) {
      audio.setSinkId("").catch(() => recover(audio));
    }
    const output = audio.createGain();
    output.gain.value = 0;
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 9;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.005;
    limiter.release.value = 0.3;
    output.connect(limiter).connect(audio.destination);
    song = music(audio, output);
    volume = output;
    const buffer = audio.createBuffer(
      1,
      audio.sampleRate * 5,
      audio.sampleRate
    );
    const noise = buffer.getChannelData(0);
    let seed = 36_590;
    for (let i = 0; i < noise.length; i += 1) {
      seed = (seed * 16_807) % 2_147_483_647;
      noise[i] = seed / 1_073_741_824 - 1;
    }
    const ambient = (hz: number) => {
      const texture = audio.createBufferSource();
      texture.buffer = buffer;
      texture.loop = true;
      const filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = hz;
      const gain = audio.createGain();
      gain.gain.value = 0;
      texture.connect(filter).connect(gain).connect(output);
      texture.start();
      return gain;
    };
    waves = ambient(480);
    rain = ambient(4200);
    rumble = ambient(107);
    const modulation = audio.createOscillator();
    modulation.frequency.value = 0.129;
    const strength = audio.createGain();
    strength.gain.value = 0.037;
    modulation.connect(strength).connect(waves.gain);
    modulation.start();
    return audio;
  }
  function unlock() {
    try {
      resume(connect());
      return true;
    } catch {
      blocked();
      return false;
    }
  }

  const controls = {
    unlock,
    set: (playing: boolean, weather: Sky) => {
      requested = playing;
      sky = weather;
      if (playing && !context && !unlock()) {
        return;
      }
      if (!(context && volume && waves && rain)) {
        return;
      }
      clearTimeout(muting);
      if (playing) {
        song?.start();
        resume(context);
      } else {
        song?.stop();
        if (context.state !== "closed") {
          muting = window.setTimeout(
            () => context?.suspend().catch(() => undefined),
            405
          );
        }
      }
      const now = context.currentTime;
      if (rumble && (!playing || weather !== "Storm")) {
        rumble.gain.cancelScheduledValues(now);
        rumble.gain.setTargetAtTime(0, now, 0.14);
      }
      volume.gain.setTargetAtTime(playing ? 0.62 : 0, now, 0.07);
      waves.gain.setTargetAtTime(
        weather === "Storm" ? 0.195 : 0.101,
        now,
        0.36
      );
      rain.gain.setTargetAtTime(
        weather === "Rain" || weather === "Storm" ? 0.067 : 0,
        now,
        0.3
      );
    },
    thunder: () => {
      if (context?.state !== "running" || !rumble) {
        return;
      }
      const { gain } = rumble;
      const t = context.currentTime + 0.55;
      gain.setValueAtTime(0, t);
      gain.linearRampToValueAtTime(1.48, t + 0.087);
      gain.exponentialRampToValueAtTime(0.38, t + 0.37);
      gain.linearRampToValueAtTime(0.76, t + 0.61);
      gain.exponentialRampToValueAtTime(0.001, t + 3.1);
    },
    note: (frequency: number, seconds: number, level = 0.09) => {
      if (!(context?.state === "running" && volume)) {
        return;
      }
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const t = context.currentTime;
      oscillator.frequency.value = frequency;
      oscillator.frequency.exponentialRampToValueAtTime(
        frequency * 0.84,
        t + seconds
      );
      envelope.gain.setValueAtTime(0.0001, t);
      envelope.gain.linearRampToValueAtTime(level, t + 0.01);
      envelope.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      oscillator.connect(envelope).connect(volume);
      oscillator.start();
      oscillator.stop(t + seconds);
    },
    close: () => {
      clearTimeout(muting);
      song?.stop();
      const active = context;
      context = undefined;
      return active?.close();
    },
  };
  return controls;
}
