import type { DrumHit } from '../instruments/drums';

export interface DrumBeatPreset {
  id: string;
  name: string;
  genre: string;
  bpm: number;
  timeSignature: [number, number];
  stepsPerBar: number;
  pattern: Partial<Record<DrumHit, Record<number, number>>>;
}

/**
 * Seven familiar, musical drum beats—each with its own rhythm,
 * accent contour, and percussion voicing.
 */
export const DRUM_BEAT_LIBRARY: DrumBeatPreset[] = [
  {
    id: 'basic-pop',
    name: 'Basic Pop',
    genre: 'Pop',
    bpm: 110,
    timeSignature: [4, 4],
    stepsPerBar: 16,
    pattern: {
      kick: { 0: 0.95, 8: 0.92, 10: 0.68 },
      snare: { 4: 0.9, 12: 0.92 },
      hihat: { 0: 0.72, 2: 0.48, 4: 0.68, 6: 0.46, 8: 0.72, 10: 0.48, 12: 0.68, 14: 0.46 },
    },
  },
  {
    id: 'rock-beat',
    name: 'Rock',
    genre: 'Rock',
    bpm: 122,
    timeSignature: [4, 4],
    stepsPerBar: 16,
    pattern: {
      kick: { 0: 1.0, 6: 0.75, 8: 0.96, 14: 0.7 },
      snare: { 4: 1.0, 12: 0.98 },
      hihat: { 0: 0.8, 2: 0.62, 4: 0.78, 6: 0.6, 8: 0.8, 10: 0.62, 12: 0.78 },
      openhat: { 14: 0.74 },
      crash: { 0: 0.58 },
    },
  },
  {
    id: 'hip-hop',
    name: 'Hip-Hop',
    genre: 'Hip-Hop',
    bpm: 88,
    timeSignature: [4, 4],
    stepsPerBar: 16,
    pattern: {
      kick: { 0: 0.98, 3: 0.62, 7: 0.72, 10: 0.9 },
      snare: { 4: 0.96, 12: 0.98, 15: 0.34 },
      hihat: { 0: 0.68, 2: 0.48, 4: 0.62, 6: 0.5, 8: 0.68, 10: 0.48, 12: 0.62 },
      openhat: { 14: 0.58 },
    },
  },
  {
    id: 'lofi-beat',
    name: 'Lo-fi',
    genre: 'Lo-fi',
    bpm: 78,
    timeSignature: [4, 4],
    stepsPerBar: 16,
    pattern: {
      kick: { 0: 0.86, 7: 0.54, 10: 0.78 },
      snare: { 4: 0.74, 12: 0.76, 9: 0.28, 15: 0.26 },
      hihat: { 0: 0.46, 2: 0.3, 4: 0.42, 6: 0.32, 8: 0.46, 10: 0.28, 12: 0.44, 14: 0.34 },
    },
  },
  {
    id: 'funk-beat',
    name: 'Funk',
    genre: 'Funk',
    bpm: 108,
    timeSignature: [4, 4],
    stepsPerBar: 16,
    pattern: {
      kick: { 0: 0.96, 6: 0.74, 10: 0.92, 13: 0.62 },
      snare: { 4: 0.94, 7: 0.3, 9: 0.34, 12: 0.96, 15: 0.36 },
      hihat: {
        0: 0.72, 1: 0.36, 2: 0.58, 3: 0.38,
        4: 0.68, 5: 0.36, 6: 0.56, 7: 0.38,
        8: 0.72, 9: 0.36, 10: 0.58, 11: 0.38,
        12: 0.68, 13: 0.36, 14: 0.62,
      },
      openhat: { 15: 0.64 },
    },
  },
  {
    id: 'slow-ballad',
    name: 'Slow Ballad',
    genre: 'Ballad',
    bpm: 72,
    timeSignature: [4, 4],
    stepsPerBar: 16,
    pattern: {
      kick: { 0: 0.8, 10: 0.62 },
      snare: { 4: 0.66, 12: 0.68 },
      hihat: { 0: 0.42, 4: 0.36, 8: 0.4, 12: 0.36 },
      ride: { 2: 0.28, 6: 0.26, 10: 0.28, 14: 0.26 },
      tom: { 15: 0.42 },
    },
  },
  {
    id: 'edm-beat',
    name: 'Electronic Dance',
    genre: 'Dance',
    bpm: 124,
    timeSignature: [4, 4],
    stepsPerBar: 16,
    pattern: {
      kick: { 0: 1.0, 4: 0.98, 8: 1.0, 12: 0.98 },
      snare: { 4: 0.88, 12: 0.9 },
      hihat: { 0: 0.42, 4: 0.42, 8: 0.42, 12: 0.42 },
      openhat: { 2: 0.78, 6: 0.78, 10: 0.78, 14: 0.82 },
      ride: { 2: 0.3, 6: 0.3, 10: 0.3, 14: 0.3 },
    },
  },
];

export function getDrumBeatById(id: string): DrumBeatPreset {
  return DRUM_BEAT_LIBRARY.find((b) => b.id === id) ?? DRUM_BEAT_LIBRARY[0];
}
