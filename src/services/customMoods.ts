import { buildChord, type ChordSpec } from './chordEngine';
import type { ChordProgressionPreset } from './chordProgressions';

export const MAJOR_CHORD_OPTIONS: ChordSpec[] = [
  buildChord('C', 'major'),
  buildChord('D', 'major'),
  buildChord('E', 'major'),
  buildChord('F', 'major'),
  buildChord('G', 'major'),
  buildChord('A', 'major'),
  buildChord('B', 'major'),
];

export const MINOR_CHORD_OPTIONS: ChordSpec[] = [
  buildChord('C', 'minor'),
  buildChord('D', 'minor'),
  buildChord('E', 'minor'),
  buildChord('F', 'minor'),
  buildChord('G', 'minor'),
  buildChord('A', 'minor'),
  buildChord('B', 'minor'),
];

export interface CustomMoodPreset extends ChordProgressionPreset {
  isCustom: true;
}

const STORAGE_KEY = 'symphony-custom-moods-v1';

export function loadCustomMoods(): CustomMoodPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m): m is CustomMoodPreset =>
        m &&
        typeof m.id === 'string' &&
        typeof m.name === 'string' &&
        Array.isArray(m.chords) &&
        m.chords.length === 4
    );
  } catch {
    return [];
  }
}

export function saveCustomMoods(moods: CustomMoodPreset[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(moods));
  } catch {
    // Ignore storage errors
  }
}

export function buildCustomMood(
  name: string,
  chords: [ChordSpec, ChordSpec, ChordSpec, ChordSpec],
  existingId?: string
): CustomMoodPreset {
  const cleanName = name.trim() || 'Custom Mood';
  return {
    id: existingId ?? `custom-${Date.now()}`,
    name: cleanName,
    mood: 'Custom',
    chordsLabel: chords.map((c) => c.symbol).join(' – '),
    defaultBpm: 100,
    chords,
    isCustom: true,
  };
}
