import { buildChord, type ChordSpec } from './chordEngine';

export type CustomProgressionTarget = 'both' | 'slot-1' | 'slot-2' | 'hands';

export type ChordDurationBars = 1 | 2 | 4;

export type FourChordSlots = [
  ChordSpec | null,
  ChordSpec | null,
  ChordSpec | null,
  ChordSpec | null,
];

/**
 * The seven primary major chords available in "Build Your Progression".
 */
export const MAJOR_CHORD_OPTIONS: ChordSpec[] = [
  buildChord('C', 'major'),
  buildChord('D', 'major'),
  buildChord('E', 'major'),
  buildChord('F', 'major'),
  buildChord('G', 'major'),
  buildChord('A', 'major'),
  buildChord('B', 'major'),
];

/**
 * The seven primary minor chords available in "Build Your Progression".
 */
export const MINOR_CHORD_OPTIONS: ChordSpec[] = [
  buildChord('C', 'minor'),
  buildChord('D', 'minor'),
  buildChord('E', 'minor'),
  buildChord('F', 'minor'),
  buildChord('G', 'minor'),
  buildChord('A', 'minor'),
  buildChord('B', 'minor'),
];

export const DURATION_OPTIONS: Array<{ bars: ChordDurationBars; label: string }> = [
  { bars: 1, label: '1 Bar' },
  { bars: 2, label: '2 Bars' },
  { bars: 4, label: '4 Bars' },
];

export const TARGET_OPTIONS: Array<{ id: CustomProgressionTarget; label: string; shortLabel: string }> = [
  { id: 'both', label: 'Both follow progression', shortLabel: 'Both Auto' },
  { id: 'slot-1', label: 'Inst 01 auto · Inst 02 hand', shortLabel: '01 Auto · 02 Hand' },
  { id: 'slot-2', label: 'Inst 02 auto · Inst 01 hand', shortLabel: '02 Auto · 01 Hand' },
  { id: 'hands', label: 'Play custom progression with both hands', shortLabel: 'Both Hands' },
];

export const EMPTY_CHORD_SLOTS: FourChordSlots = [null, null, null, null];
