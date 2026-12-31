import * as Tone from 'tone';
import type { PlayableInstrument } from './piano';

export function createBass(): PlayableInstrument {
  const output = new Tone.Gain(1);
  const lowShelf = new Tone.Filter({ type: 'lowshelf', frequency: 145, gain: 3.0 }).connect(output);
  const warmth = new Tone.Filter({ type: 'lowpass', frequency: 980, rolloff: -12 }).connect(lowShelf);

  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.015, decay: 0.42, sustain: 0.48, release: 0.55 },
    volume: -6,
  }).connect(warmth);
  synth.maxPolyphony = 6;

  return {
    triggerChord(plan, velocity = 0.82, time) {
      const baseTime = time ?? Tone.now();
      const safeVel = Math.max(0.25, Math.min(0.95, velocity));
      plan.notes.forEach((n, idx) => {
        synth.triggerAttackRelease(n, plan.defaultDuration, baseTime + idx * plan.staggerSec, idx === 0 ? safeVel : safeVel * 0.65);
      });
    },
    triggerAttack(note, velocity = 0.82, time) {
      synth.triggerAttack(note, time, Math.max(0.25, Math.min(1, velocity)));
    },
    triggerRelease(note, time) {
      if (note) synth.triggerRelease(note, time);
    },
    triggerAttackRelease(note, duration = '2n', velocity = 0.82, time) {
      synth.triggerAttackRelease(note, duration, time, Math.max(0.25, Math.min(1, velocity)));
    },
    setExpression(value: number) {
      const clamped = Math.max(0, Math.min(1, value));
      warmth.frequency.rampTo(520 + clamped * 920, 0.08);
    },
    releaseAll() {
      synth.releaseAll();
    },
    connect(destination) {
      output.connect(destination);
    },
    getStatus() {
      return 'synth';
    },
    dispose() {
      synth.dispose();
      warmth.dispose();
      lowShelf.dispose();
      output.dispose();
    },
  };
}
