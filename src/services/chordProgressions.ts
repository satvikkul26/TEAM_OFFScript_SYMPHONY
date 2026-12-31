import { buildChord, type ChordSpec } from './chordEngine';

export interface ChordProgressionPreset {
  id: string;
  name: string;
  mood: string;
  chordsLabel: string;
  defaultBpm: number;
  chords: [ChordSpec, ChordSpec, ChordSpec, ChordSpec];
}

/**
 * Four simple, popular chord progressions designed for effortless playing.
 * Every progression contains exactly four chords shared across all melodic instruments.
 */
export const CHORD_PROGRESSIONS: ChordProgressionPreset[] = [
  {
    id: 'happy',
    name: 'Happy',
    mood: 'Happy / Pop',
    chordsLabel: 'C – G – Am – F',
    defaultBpm: 108,
    chords: [
      buildChord('C', 'major'),
      buildChord('G', 'major'),
      buildChord('A', 'minor'),
      buildChord('F', 'major'),
    ],
  },
  {
    id: 'emotional',
    name: 'Emotional',
    mood: 'Emotional',
    chordsLabel: 'Am – F – C – G',
    defaultBpm: 86,
    chords: [
      buildChord('A', 'minor'),
      buildChord('F', 'major'),
      buildChord('C', 'major'),
      buildChord('G', 'major'),
    ],
  },
  {
    id: 'energetic',
    name: 'Energetic',
    mood: 'Uplifting',
    chordsLabel: 'G – D – Em – C',
    defaultBpm: 118,
    chords: [
      buildChord('G', 'major'),
      buildChord('D', 'major'),
      buildChord('E', 'minor'),
      buildChord('C', 'major'),
    ],
  },
  {
    id: 'calm',
    name: 'Calm',
    mood: 'Relaxed',
    chordsLabel: 'C – Am – F – G',
    defaultBpm: 84,
    chords: [
      buildChord('C', 'major'),
      buildChord('A', 'minor'),
      buildChord('F', 'major'),
      buildChord('G', 'major'),
    ],
  },
];

export function getProgressionById(id: string): ChordProgressionPreset {
  return CHORD_PROGRESSIONS.find((p) => p.id === id) ?? CHORD_PROGRESSIONS[0];
}
