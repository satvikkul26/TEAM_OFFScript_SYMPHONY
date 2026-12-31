import * as Tone from 'tone';
import type { VoicedChordPlan } from '../services/instrumentVoicing';

export interface PlayableInstrument {
  triggerChord(plan: VoicedChordPlan, velocity?: number, time?: number): void;
  triggerAttack(note: string, velocity?: number, time?: number): void;
  triggerRelease(note?: string, time?: number): void;
  triggerAttackRelease(note: string, duration?: string | number, velocity?: number, time?: number): void;
  strum?(notes: string[], direction: 'down' | 'up', velocity?: number): void;
  setExpression?(value: number): void;
  releaseAll(): void;
  connect(destination: Tone.ToneAudioNode): void;
  getStatus(): 'ready' | 'loading' | 'synth';
  dispose(): void;
}

const SALAMANDER_URLS: Record<string, string> = {
  A1: 'A1.mp3',
  C2: 'C2.mp3',
  'D#2': 'Ds2.mp3',
  'F#2': 'Fs2.mp3',
  A2: 'A2.mp3',
  C3: 'C3.mp3',
  'D#3': 'Ds3.mp3',
  'F#3': 'Fs3.mp3',
  A3: 'A3.mp3',
  C4: 'C4.mp3',
  'D#4': 'Ds4.mp3',
  'F#4': 'Fs4.mp3',
  A4: 'A4.mp3',
  C5: 'C5.mp3',
  'D#5': 'Ds5.mp3',
  'F#5': 'Fs5.mp3',
  A5: 'A5.mp3',
  C6: 'C6.mp3',
};

export function createAcousticPiano(onStatusChange?: (s: 'ready' | 'loading' | 'synth') => void): PlayableInstrument {
  const output = new Tone.Gain(1);
  const eq = new Tone.EQ3({ low: 1.5, mid: -0.5, high: 0.5 }).connect(output);

  const fallback = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle8' },
    envelope: { attack: 0.008, decay: 1.05, sustain: 0.14, release: 1.35 },
    volume: -8,
  }).connect(eq);
  fallback.maxPolyphony = 12;

  let samplerLoaded = false;
  let disposed = false;

  onStatusChange?.('loading');

  const sampler = new Tone.Sampler({
    urls: SALAMANDER_URLS,
    baseUrl: 'https://tonejs.github.io/audio/salamander/',
    release: 1.25,
    onload: () => {
      if (disposed) return;
      samplerLoaded = true;
      onStatusChange?.('ready');
    },
    onerror: () => {
      if (disposed) return;
      samplerLoaded = false;
      onStatusChange?.('synth');
    },
  }).connect(eq);

  const timer = window.setTimeout(() => {
    if (!samplerLoaded && !disposed) {
      onStatusChange?.('synth');
    }
  }, 8000);

  return {
    triggerChord(plan, velocity = 0.78, time) {
      const baseTime = time ?? Tone.now();
      const safeVel = Math.max(0.2, Math.min(0.96, velocity));
      plan.notes.forEach((n, idx) => {
        const t = baseTime + idx * plan.staggerSec;
        const noteVel = idx === 0 ? safeVel : safeVel * 0.88;
        if (samplerLoaded) {
          sampler.triggerAttackRelease(n, plan.defaultDuration, t, noteVel);
        } else {
          fallback.triggerAttackRelease(n, plan.defaultDuration, t, noteVel);
        }
      });
    },
    triggerAttack(note, velocity = 0.75, time) {
      const safeVel = Math.max(0.15, Math.min(1, velocity));
      if (samplerLoaded) sampler.triggerAttack(note, time, safeVel);
      else fallback.triggerAttack(note, time, safeVel);
    },
    triggerRelease(note, time) {
      if (!note) return;
      if (samplerLoaded) sampler.triggerRelease(note, time);
      else fallback.triggerRelease(note, time);
    },
    triggerAttackRelease(note, duration = '2n', velocity = 0.75, time) {
      const safeVel = Math.max(0.15, Math.min(1, velocity));
      if (samplerLoaded) sampler.triggerAttackRelease(note, duration, time, safeVel);
      else fallback.triggerAttackRelease(note, duration, time, safeVel);
    },
    releaseAll() {
      sampler.releaseAll();
      fallback.releaseAll();
    },
    connect(destination) {
      output.connect(destination);
    },
    getStatus() {
      return samplerLoaded ? 'ready' : 'synth';
    },
    dispose() {
      disposed = true;
      window.clearTimeout(timer);
      sampler.dispose();
      fallback.dispose();
      eq.dispose();
      output.dispose();
    },
  };
}

export function createElectricPiano(): PlayableInstrument {
  const output = new Tone.Gain(1);
  const tremolo = new Tone.Tremolo({ frequency: 4.0, depth: 0.2 }).connect(output).start();
  const chorus = new Tone.Chorus({ frequency: 1.4, delayTime: 3.5, depth: 0.25, wet: 0.22 }).connect(tremolo).start();
  const lowpass = new Tone.Filter({ type: 'lowpass', frequency: 3300, rolloff: -12 }).connect(chorus);

  const synth = new Tone.PolySynth(Tone.FMSynth, {
    harmonicity: 1.0,
    modulationIndex: 3.2,
    oscillator: { type: 'sine' },
    modulation: { type: 'triangle' },
    envelope: { attack: 0.01, decay: 1.25, sustain: 0.3, release: 1.4 },
    modulationEnvelope: { attack: 0.008, decay: 0.45, sustain: 0.08, release: 0.6 },
    volume: -8,
  }).connect(lowpass);
  synth.maxPolyphony = 12;

  return {
    triggerChord(plan, velocity = 0.74, time) {
      const baseTime = time ?? Tone.now();
      const safeVel = Math.max(0.2, Math.min(0.95, velocity));
      plan.notes.forEach((n, idx) => {
        synth.triggerAttackRelease(n, plan.defaultDuration, baseTime + idx * plan.staggerSec, idx === 0 ? safeVel : safeVel * 0.86);
      });
    },
    triggerAttack(note, velocity = 0.72, time) {
      synth.triggerAttack(note, time, Math.max(0.18, Math.min(1, velocity)));
    },
    triggerRelease(note, time) {
      if (note) synth.triggerRelease(note, time);
    },
    triggerAttackRelease(note, duration = '2n', velocity = 0.72, time) {
      synth.triggerAttackRelease(note, duration, time, Math.max(0.18, Math.min(1, velocity)));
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
      lowpass.dispose();
      chorus.dispose();
      tremolo.dispose();
      output.dispose();
    },
  };
}
