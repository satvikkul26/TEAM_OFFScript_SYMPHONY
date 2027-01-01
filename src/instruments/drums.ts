import * as Tone from 'tone';
import type { PlayableInstrument } from './piano';

export type DrumHit = 'kick' | 'snare' | 'hihat' | 'openhat' | 'tom' | 'crash' | 'ride';

export interface DrumInstrument extends PlayableInstrument {
  triggerDrum(pad: DrumHit, velocity?: number, time?: number): void;
}

/**
 * Clean, click-free acoustic-inspired drum kit tuned with generous headroom
 * so stacked hits + chords stay punchy and never crackle or clip.
 */
export function createDrums(): DrumInstrument {
  const output = new Tone.Gain(0.82);
  const compressor = new Tone.Compressor({
    threshold: -18,
    ratio: 2.5,
    attack: 0.012,
    release: 0.18,
  }).connect(output);

  // Kick — slightly softened 6ms attack removes DC click transients
  const kick = new Tone.MembraneSynth({
    pitchDecay: 0.055,
    octaves: 5.0,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.006, decay: 0.3, sustain: 0.005, release: 0.24 },
    volume: -6,
  }).connect(compressor);

  // Snare (dual layer: warm body + filtered wire snap)
  const snareBody = new Tone.MembraneSynth({
    pitchDecay: 0.024,
    octaves: 2.1,
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.004, decay: 0.1, sustain: 0, release: 0.08 },
    volume: -12,
  }).connect(compressor);

  const snareFilter = new Tone.Filter({ type: 'bandpass', frequency: 1900, Q: 0.85 }).connect(compressor);
  const snareNoise = new Tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.005, decay: 0.15, sustain: 0, release: 0.06 },
    volume: -10,
  }).connect(snareFilter);

  // Closed Hi-Hat
  const hihatFilter = new Tone.Filter({ type: 'highpass', frequency: 6600 }).connect(compressor);
  const hihat = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.004, decay: 0.045, sustain: 0, release: 0.025 },
    volume: -17,
  }).connect(hihatFilter);

  // Open Hi-Hat
  const openhatFilter = new Tone.Filter({ type: 'highpass', frequency: 5600 }).connect(compressor);
  const openhat = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.005, decay: 0.3, sustain: 0.01, release: 0.16 },
    volume: -17,
  }).connect(openhatFilter);

  // Floor Tom
  const tom = new Tone.MembraneSynth({
    pitchDecay: 0.045,
    octaves: 2.8,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.006, decay: 0.26, sustain: 0.005, release: 0.2 },
    volume: -9,
  }).connect(compressor);

  // Crash Cymbal
  const crashFilter = new Tone.Filter({ type: 'bandpass', frequency: 4600, Q: 0.5 }).connect(compressor);
  const crash = new Tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.012, decay: 1.2, sustain: 0, release: 0.45 },
    volume: -14,
  }).connect(crashFilter);

  // Ride Cymbal — lightweight filtered noise ring (replaces CPU-heavy 6-osc MetalSynth)
  const rideHigh = new Tone.Filter({ type: 'highpass', frequency: 4200 }).connect(compressor);
  const rideBand = new Tone.Filter({ type: 'peaking', frequency: 5600, Q: 2.2, gain: 4 }).connect(rideHigh);
  const ride = new Tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.004, decay: 0.48, sustain: 0, release: 0.2 },
    volume: -16,
  }).connect(rideBand);

  const triggerDrum = (pad: DrumHit, velocity = 0.85, time?: number) => {
    const v = Math.max(0.18, Math.min(0.95, velocity));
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
        ride.triggerAttackRelease('8n', t, v * 0.85);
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
      rideBand.dispose();
      rideHigh.dispose();
      compressor.dispose();
      output.dispose();
    },
  };
}
