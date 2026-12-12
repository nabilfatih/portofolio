// An original sixteen-bar tune in D. Bass, inner voicing and treble are
// independent so the second pass can answer the melody with a different line.
interface Bar {
  readonly bass: number;
  readonly chord: readonly number[];
  readonly melody: readonly (readonly [beat: number, note: number])[];
}

const bars: readonly Bar[] = [
  {
    bass: 43,
    chord: [50, 54, 59, 62],
    melody: [
      [0, 69],
      [1.6, 66],
      [2.5, 64],
      [3, 62],
    ],
  },
  {
    bass: 45,
    chord: [52, 55, 59, 62],
    melody: [
      [0.55, 64],
      [2, 69],
      [3.55, 71],
    ],
  },
  {
    bass: 42,
    chord: [49, 52, 57, 61],
    melody: [
      [0, 73],
      [1.55, 69],
      [2, 66],
    ],
  },
  {
    bass: 47,
    chord: [54, 57, 61, 62],
    melody: [
      [0.55, 64],
      [1, 62],
      [2.6, 66],
      [3, 69],
    ],
  },
  {
    bass: 40,
    chord: [47, 54, 55, 62],
    melody: [
      [0, 71],
      [1.5, 67],
      [2.1, 66],
      [3.55, 64],
    ],
  },
  {
    bass: 45,
    chord: [52, 55, 59, 61],
    melody: [
      [0, 62],
      [1, 61],
      [2, 64],
    ],
  },
  {
    bass: 38,
    chord: [50, 54, 57, 61],
    melody: [
      [0, 62],
      [2.6, 57],
      [3.1, 62],
    ],
  },
  {
    bass: 50,
    chord: [54, 57, 60, 64],
    melody: [
      [0.6, 64],
      [1, 66],
      [3.5, 69],
    ],
  },
  {
    bass: 43,
    chord: [50, 54, 59, 62],
    melody: [
      [0, 71],
      [1.5, 74],
      [2, 73],
      [3.55, 71],
    ],
  },
  {
    bass: 45,
    chord: [52, 55, 59, 62],
    melody: [
      [0, 69],
      [1.55, 64],
      [2.05, 62],
      [3, 64],
    ],
  },
  {
    bass: 42,
    chord: [52, 57, 61, 66],
    melody: [
      [0.6, 69],
      [1, 73],
      [2.6, 76],
    ],
  },
  {
    bass: 47,
    chord: [50, 54, 57, 61],
    melody: [
      [0, 74],
      [1.6, 71],
      [2.05, 69],
      [3.55, 66],
    ],
  },
  {
    bass: 40,
    chord: [50, 54, 55, 59],
    melody: [
      [0, 67],
      [1.5, 64],
      [2.1, 62],
    ],
  },
  {
    bass: 45,
    chord: [52, 55, 57, 61],
    melody: [
      [0, 66],
      [1, 64],
      [1.6, 61],
      [2.5, 57],
    ],
  },
  {
    bass: 38,
    chord: [50, 54, 57, 61],
    melody: [
      [0, 62],
      [2, 66],
      [3.55, 64],
    ],
  },
  {
    bass: 45,
    chord: [52, 54, 59, 62],
    melody: [
      [0, 62],
      [2.6, 59],
      [3, 62],
    ],
  },
];

const beat = 60 / 72;
const barLength = beat * 4;
const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12);

// Shared by the real-time player and the offline listening check. Schedule
// against the audio clock so frame drops cannot disturb the rhythm.
export function piano(context: BaseAudioContext, output: AudioNode) {
  const harmonics = new Float32Array([0, 1, 0.27, 0.105, 0.035, 0.019, 0.008]);
  const felt = context.createPeriodicWave(
    new Float32Array(harmonics.length),
    harmonics
  );
  const wood = context.createBiquadFilter();
  wood.type = "lowpass";
  wood.frequency.value = 2450;
  wood.Q.value = 0.28;
  wood.connect(output);
  const echo = context.createDelay(1);
  echo.delayTime.value = beat * 0.75;
  const returnGain = context.createGain();
  returnGain.gain.value = 0.148;
  wood.connect(echo).connect(returnGain).connect(output);
  returnGain.connect(echo);

  function strike(note: number, start: number, level: number, length: number) {
    const base = pitch(note);
    const pan = context.createStereoPanner();
    pan.pan.value = (note - 58) * 0.012;
    pan.connect(wood);
    function voice(
      tone: number,
      peak: number,
      duration: number,
      body: boolean
    ) {
      const oscillator = context.createOscillator();
      if (body) {
        oscillator.setPeriodicWave(felt);
      }
      oscillator.frequency.value = tone;
      const envelope = context.createGain();
      const { gain } = envelope;
      gain.setValueAtTime(0, start);
      gain.linearRampToValueAtTime(peak, start + (body ? 0.014 : 0.005));
      gain.exponentialRampToValueAtTime(peak * 0.62, start + duration * 0.1);
      gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope).connect(pan);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    }
    voice(base, level, length, true);
    voice(base * 2.004, level * 0.21, 0.5 + length * 0.11, false);
  }

  return (index: number, at: number) => {
    const score = bars[index % bars.length];
    if (!score) {
      return;
    }
    const answer = Math.floor(index / bars.length) % 2 !== 0;
    strike(score.bass, at, 0.142, 3.8);
    strike(score.bass + 12, at + beat * 2.12, 0.046, 2.1);
    // Stagger the chord as a hand would play it, then pick two notes back out.
    for (const [finger, note] of score.chord.entries()) {
      strike(
        note,
        at + 0.038 + finger * (answer ? 0.073 : 0.032),
        0.065 - finger * 0.005,
        3.05
      );
    }
    const middle = score.chord[answer ? 1 : 2];
    const [, , , high] = score.chord;
    if (middle && high) {
      strike(middle, at + beat * 1.043, 0.053, 1.94);
      strike(high, at + beat * 2.55, 0.048, 1.91);
      if (answer) {
        strike(middle + 12, at + beat * 3.12, 0.032, 2.15);
      }
    }
    for (const [offset, note] of score.melody) {
      const touch = 0.017 * Math.sin(index * 1.71 + offset * 2.35);
      const volume = 0.132 + 0.015 * Math.cos(offset * 2.3 + index);
      strike(note, at + 0.027 + offset * beat + touch, volume, 2.68);
    }
  };
}

export function music(context: AudioContext, output: GainNode) {
  const play = piano(context, output);
  let index = 0;
  let next = 0;
  let timer = 0;
  const schedule = () => {
    if (next < context.currentTime) {
      next = context.currentTime + 0.036;
    }
    if (next < context.currentTime + 0.7) {
      play(index, next);
      index += 1;
      next += barLength;
    }
    timer = window.setTimeout(
      schedule,
      Math.max(120, (next - context.currentTime - 0.58) * 1000)
    );
  };
  return {
    start: () => {
      if (!timer) {
        schedule();
      }
    },
    stop: () => {
      clearTimeout(timer);
      timer = 0;
    },
  };
}
