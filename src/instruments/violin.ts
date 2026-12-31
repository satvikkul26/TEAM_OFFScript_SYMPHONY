import * as Tone from 'tone';
import type { PlayableInstrument } from './piano';

export function createViolin(): PlayableInstrument {
  const output = new Tone.Gain(1);
  const bodyWarmth = new Tone.Filter({ type: 'peaking', frequency: 310, Q: 1.5, gain: 3.5 }).connect(output);
  const bridgePresence = new Tone.Filter({ type: 'lowpass', frequency: 2600, rolloff: -12 }).connect(bodyWarmth);
  const chorus = new Tone.Chorus({ frequency: 1.8, delayTime: 4.5, depth: 0.24, wet: 0.28 }).connect(bridgePresence).start();
  const vibrato = new Tone.Vibrato({ frequency: 5.2, depth: 0.14, wet: 0.72 }).connect(chorus);

  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'sawtooth' },
    envelope: { attack: 0.24, decay: 0.25, sustain: 0.78, release: 0.8 },
    volume: -15,
  }).connect(vibrato);
  synth.maxPolyphony = 8;

  return {
    triggerChord(plan, velocity = 0.72, time) {
      const baseTime = time ?? Tone.now();
      const safeVel = Math.max(0.2, Math.min(0.92, velocity));
      plan.notes.forEach((n, idx) => {
        synth.triggerAttackRelease(n, plan.defaultDuration, baseTime + idx * plan.staggerSec, safeVel * (idx === 0 ? 1 : 0.85));
      });
    },
    triggerAttack(note, velocity = 0.72, time) {
      synth.triggerAttack(note, time, Math.max(0.2, Math.min(1, velocity)));
    },
    triggerRelease(note, time) {
      if (note) synth.triggerRelease(note, time);
    },
    triggerAttackRelease(note, duration = '2n', velocity = 0.72, time) {
      synth.triggerAttackRelease(note, duration, time, Math.max(0.2, Math.min(1, velocity)));
    },
    setExpression(value: number) {
      const clamped = Math.max(0, Math.min(1, value));
      bridgePresence.frequency.rampTo(1100 + clamped * 2800, 0.08);
      vibrato.depth.value = 0.08 + clamped * 0.18;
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
      vibrato.dispose();
      chorus.dispose();
      bridgePresence.dispose();
      bodyWarmth.dispose();
      output.dispose();
    },
  };
}
