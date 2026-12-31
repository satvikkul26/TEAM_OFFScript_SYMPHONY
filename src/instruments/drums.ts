import * as Tone from 'tone';
import type { PlayableInstrument } from './piano';

export type DrumHit = 'kick' | 'snare' | 'hihat' | 'openhat' | 'tom' | 'crash' | 'ride';

export interface DrumInstrument extends PlayableInstrument {
  triggerDrum(pad: DrumHit, velocity?: number, time?: number): void;
}

/**
 * Tactile acoustic-inspired drum kit combining membrane punch,
 * filtered noise snare wire, and metallic cymbal synthesis.
 */
export function createDrums(): DrumInstrument {
  const output = new Tone.Gain(1);
  const compressor = new Tone.Compressor({ threshold: -16, ratio: 3.5, attack: 0.005, release: 0.14 }).connect(output);

  // Kick
  const kick = new Tone.MembraneSynth({
    pitchDecay: 0.055,
    octaves: 5.5,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.002, decay: 0.34, sustain: 0.01, release: 0.3 },
    volume: 1,
  }).connect(compressor);

  // Snare (dual layer: body + wire snap)
  const snareBody = new Tone.MembraneSynth({
    pitchDecay: 0.025,
    octaves: 2.2,
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.08 },
    volume: -6,
  }).connect(compressor);

  const snareFilter = new Tone.Filter({ type: 'bandpass', frequency: 1950, Q: 0.85 }).connect(compressor);
  const snareNoise = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.001, decay: 0.17, sustain: 0, release: 0.06 },
    volume: -4,
  }).connect(snareFilter);

  // Closed Hi-Hat
  const hihatFilter = new Tone.Filter({ type: 'highpass', frequency: 6800 }).connect(compressor);
  const hihat = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.001, decay: 0.048, sustain: 0, release: 0.02 },
    volume: -10,
  }).connect(hihatFilter);

  // Open Hi-Hat
  const openhatFilter = new Tone.Filter({ type: 'highpass', frequency: 5800 }).connect(compressor);
  const openhat = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.002, decay: 0.34, sustain: 0.02, release: 0.18 },
    volume: -10,
  }).connect(openhatFilter);

  // Floor Tom
  const tom = new Tone.MembraneSynth({
    pitchDecay: 0.045,
    octaves: 3,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.002, decay: 0.28, sustain: 0.01, release: 0.22 },
    volume: -2,
  }).connect(compressor);

  // Crash Cymbal
  const crashFilter = new Tone.Filter({ type: 'bandpass', frequency: 4800, Q: 0.45 }).connect(compressor);
  const crash = new Tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.003, decay: 1.35, sustain: 0, release: 0.55 },
    volume: -7,
  }).connect(crashFilter);

  // Ride Cymbal
  const ride = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 0.65, release: 0.25 },
    harmonicity: 5.1,
    modulationIndex: 28,
    resonance: 4200,
    octaves: 1.2,
    volume: -18,
  }).connect(compressor);

  const triggerDrum = (pad: DrumHit, velocity = 0.85, time?: number) => {
    const v = Math.max(0.2, Math.min(1, velocity));
    const t = time ?? Tone.now();
    switch (pad) {
      case 'kick':
        kick.triggerAttackRelease('C1', '8n', t, v);
        break;
      case 'snare':
        snareBody.triggerAttackRelease('E3', '16n', t, v);
        snareNoise.triggerAttackRelease('16n', t, v);
        break;
      case 'hihat':
        hihat.triggerAttackRelease('32n', t, v);
        break;
      case 'openhat':
        openhat.triggerAttackRelease('8n', t, v);
        break;
      case 'tom':
        tom.triggerAttackRelease('G2', '8n', t, v);
        break;
      case 'crash':
        crash.triggerAttackRelease('2n', t, v);
        break;
      case 'ride':
        ride.triggerAttackRelease('C6', '8n', t, v * 0.85);
        break;
    }
  };

  return {
    triggerDrum,
    triggerChord(_plan, velocity) {
      triggerDrum('kick', velocity);
    },
    triggerAttack(note, velocity) {
      triggerDrum((note as DrumHit) || 'snare', velocity);
    },
    triggerRelease() {},
    triggerAttackRelease(note, _duration, velocity) {
      triggerDrum((note as DrumHit) || 'snare', velocity);
    },
    releaseAll() {},
    connect(destination) {
      output.connect(destination);
    },
    getStatus() {
      return 'synth';
    },
    dispose() {
      kick.dispose();
      snareBody.dispose();
      snareNoise.dispose();
      snareFilter.dispose();
      hihat.dispose();
      hihatFilter.dispose();
      openhat.dispose();
      openhatFilter.dispose();
      tom.dispose();
      crash.dispose();
      crashFilter.dispose();
      ride.dispose();
      compressor.dispose();
      output.dispose();
    },
  };
}
