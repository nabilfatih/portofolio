import { music } from "./music.ts";
import type { Sky } from "./weather.ts";

/** Local, opt-in foley. No remote audio or microphone permission. */
export function soundscape(blocked: () => void) {
  let context: AudioContext | undefined;
  let waves: GainNode | undefined;
  let rain: GainNode | undefined;
  let volume: GainNode | undefined;
  let rumble: GainNode | undefined;
  let muting = 0;
  let song: ReturnType<typeof music> | undefined;

  function connect() {
    if (context) {
      return context;
    }
    const audio = new AudioContext();
    context = audio;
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
  return {
    unlock: () => {
      try {
        const audio = connect();
        if (audio.state === "suspended") {
          audio.resume().catch(blocked);
        }
        return true;
      } catch {
        blocked();
        return false;
      }
    },
    set: (playing: boolean, weather: Sky) => {
      if (!(context && volume && waves && rain)) {
        return;
      }
      clearTimeout(muting);
      if (playing) {
        song?.start();
      } else {
        song?.stop();
      }
      if (playing && context.state === "suspended") {
        context.resume().catch(blocked);
      } else if (!playing && context.state === "running") {
        muting = window.setTimeout(
          () => context?.suspend().catch(() => undefined),
          405
        );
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
      return context?.close();
    },
  };
}
