import * as Tone from 'tone';
import type { PlayableInstrument } from './piano';

export function createAcousticGuitar(): PlayableInstrument {
  const output = new Tone.Gain(1);
  const bodyLow = new Tone.Filter({ type: 'peaking', frequency: 195, Q: 1.2, gain: 3.5 }).connect(output);
  const bodyHigh = new Tone.Filter({ type: 'lowpass', frequency: 4200, rolloff: -12 }).connect(bodyLow);
  const warmth = new Tone.Filter({ type: 'peaking', frequency: 1100, Q: 1.8, gain: 1.5 }).connect(bodyHigh);

  const voices: Tone.PluckSynth[] = [];
  for (let i = 0; i < 6; i++) {
    const p = new Tone.PluckSynth({
      attackNoise: 0.9,
      dampening: 3200,
      resonance: 0.976,
      release: 1.25,
    }).connect(warmth);
    p.volume.value = -2;
    voices.push(p);
  }
  let voiceIdx = 0;
  const pickVoice = () => {
    const v = voices[voiceIdx % voices.length];
    voiceIdx++;
    return v;
  };

  const strumNotes = (notes: string[], direction: 'down' | 'up', velocity = 0.78, gap = 0.024, startTime?: number) => {
    const ordered = direction === 'down' ? notes : [...notes].reverse();
    const base = startTime ?? Tone.now();
    ordered.forEach((n, i) => {
      const v = pickVoice();
      v.dampening = 2300 + velocity * 2500;
      try {
        v.triggerAttack(n, base + i * gap);
      } catch {
        // Safe schedule skip
      }
    });
  };

  return {
    triggerChord(plan, velocity = 0.8, time) {
      const dir = plan.mode === 'strum-up' ? 'up' : 'down';
      strumNotes(plan.notes, dir, velocity, plan.staggerSec, time);
    },
    triggerAttack(note, velocity = 0.78, time) {
      const v = pickVoice();
      v.dampening = 2200 + velocity * 2600;
      v.triggerAttack(note, time);
    },
    triggerRelease() {},
    triggerAttackRelease(note, _duration, velocity = 0.78, time) {
      const v = pickVoice();
      v.dampening = 2200 + velocity * 2600;
      v.triggerAttack(note, time);
    },
    strum(notes, direction, velocity = 0.78) {
      strumNotes(notes, direction, velocity);
    },
    releaseAll() {},
    connect(destination) {
      output.connect(destination);
    },
    getStatus() {
      return 'synth';
    },
    dispose() {
      voices.forEach((v) => v.dispose());
      warmth.dispose();
      bodyHigh.dispose();
      bodyLow.dispose();
      output.dispose();
    },
  };
}

export function createElectricGuitar(): PlayableInstrument {
  const output = new Tone.Gain(1);
  const cabinet = new Tone.Filter({ type: 'lowpass', frequency: 2650, rolloff: -24 }).connect(output);
  const midPresence = new Tone.Filter({ type: 'peaking', frequency: 920, Q: 1.5, gain: 2.8 }).connect(cabinet);
  const drive = new Tone.Distortion({ distortion: 0.24, oversample: 'none', wet: 0.58 }).connect(midPresence);

  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'fatsawtooth', count: 2, spread: 8 },
    envelope: { attack: 0.012, decay: 0.52, sustain: 0.35, release: 0.78 },
    volume: -16,
  }).connect(drive);
  synth.maxPolyphony = 10;

  const strumNotes = (notes: string[], direction: 'down' | 'up', velocity = 0.78, gap = 0.016, duration = '2n.', startTime?: number) => {
    const ordered = direction === 'down' ? notes : [...notes].reverse();
    const base = startTime ?? Tone.now();
    ordered.forEach((n, i) => {
      synth.triggerAttackRelease(n, duration, base + i * gap, Math.max(0.25, Math.min(0.95, velocity)));
    });
  };

  return {
    triggerChord(plan, velocity = 0.78, time) {
      const dir = plan.mode === 'strum-up' ? 'up' : 'down';
      strumNotes(plan.notes, dir, velocity, plan.staggerSec, plan.defaultDuration, time);
    },
    triggerAttack(note, velocity = 0.78, time) {
      synth.triggerAttack(note, time, Math.max(0.2, Math.min(1, velocity)));
    },
    triggerRelease(note, time) {
      if (note) synth.triggerRelease(note, time);
    },
    triggerAttackRelease(note, duration = '2n', velocity = 0.78, time) {
      synth.triggerAttackRelease(note, duration, time, Math.max(0.2, Math.min(1, velocity)));
    },
    strum(notes, direction, velocity = 0.78) {
      strumNotes(notes, direction, velocity);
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
      drive.dispose();
      midPresence.dispose();
      cabinet.dispose();
      output.dispose();
    },
  };
}
