import * as Tone from 'tone';
import type { PlayableInstrument } from './piano';

export function createFlute(): PlayableInstrument {
  const output = new Tone.Gain(1);
  const softFilter = new Tone.Filter({ type: 'lowpass', frequency: 3000, rolloff: -12 }).connect(output);
  const vibrato = new Tone.Vibrato({ frequency: 4.8, depth: 0.11, wet: 0.65 }).connect(softFilter);

  const toneSynth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.14, decay: 0.22, sustain: 0.72, release: 0.65 },
    volume: -12,
  }).connect(vibrato);
  toneSynth.maxPolyphony = 8;

  const breathFilter = new Tone.Filter({ type: 'bandpass', frequency: 2400, Q: 2.2 }).connect(softFilter);
  const breathNoise = new Tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.12, decay: 0.28, sustain: 0.14, release: 0.35 },
    volume: -25,
  }).connect(breathFilter);

  return {
    triggerChord(plan, velocity = 0.7, time) {
      const baseTime = time ?? Tone.now();
      const safeVel = Math.max(0.2, Math.min(0.92, velocity));
      breathNoise.triggerAttackRelease(plan.defaultDuration, baseTime, safeVel * 0.6);
      plan.notes.forEach((n, idx) => {
        toneSynth.triggerAttackRelease(n, plan.defaultDuration, baseTime + idx * plan.staggerSec, safeVel * 0.9);
      });
    },
    triggerAttack(note, velocity = 0.7, time) {
      const safeVel = Math.max(0.2, Math.min(1, velocity));
      toneSynth.triggerAttack(note, time, safeVel);
      breathNoise.triggerAttack(time, safeVel * 0.6);
    },
    triggerRelease(note, time) {
      if (note) toneSynth.triggerRelease(note, time);
      breathNoise.triggerRelease(time);
    },
    triggerAttackRelease(note, duration = '2n', velocity = 0.7, time) {
      const safeVel = Math.max(0.2, Math.min(1, velocity));
      toneSynth.triggerAttackRelease(note, duration, time, safeVel);
      breathNoise.triggerAttackRelease(duration, time, safeVel * 0.6);
    },
    setExpression(value: number) {
      const clamped = Math.max(0, Math.min(1, value));
      softFilter.frequency.rampTo(1400 + clamped * 2500, 0.08);
      breathNoise.volume.value = -31 + clamped * 10;
    },
    releaseAll() {
      toneSynth.releaseAll();
      breathNoise.triggerRelease();
    },
    connect(destination) {
      output.connect(destination);
    },
    getStatus() {
      return 'synth';
    },
    dispose() {
      toneSynth.dispose();
      breathNoise.dispose();
      breathFilter.dispose();
      vibrato.dispose();
      softFilter.dispose();
      output.dispose();
    },
  };
}
