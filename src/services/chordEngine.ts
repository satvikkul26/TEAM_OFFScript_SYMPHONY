export type ChordRoot = 'C' | 'C#' | 'D' | 'D#' | 'E' | 'F' | 'F#' | 'G' | 'G#' | 'A' | 'A#' | 'B';

export type NaturalRoot = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

export type ChordType = 'major' | 'minor' | 'maj7' | 'm7' | '7' | 'sus2' | 'sus4';

export interface ChordTypeDefinition {
  id: ChordType;
  label: string;
  shortLabel: string;
  symbolSuffix: string;
  intervals: number[]; // semitones from root
  category: 'triad' | 'extended';
}

export interface ChordSpec {
  root: ChordRoot;
  type: ChordType;
  symbol: string; // e.g. "C", "Am", "Gmaj7"
  name: string;   // e.g. "C Major", "A Minor", "G Major 7th"
  notes: string[]; // Pitch names without octave, e.g. ["C", "E", "G"]
}

export const CHROMATIC_ROOTS: ChordRoot[] = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
];

export const NATURAL_ROOTS: NaturalRoot[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const DISPLAY_ROOT_MAP: Record<ChordRoot, string> = {
  C: 'C',
  'C#': 'Db',
  D: 'D',
  'D#': 'Eb',
  E: 'E',
  F: 'F',
  'F#': 'F#',
  G: 'G',
  'G#': 'Ab',
  A: 'A',
  'A#': 'Bb',
  B: 'B',
};

export const CHORD_TYPES: ChordTypeDefinition[] = [
  { id: 'major', label: 'Major', shortLabel: 'Maj', symbolSuffix: '', intervals: [0, 4, 7], category: 'triad' },
  { id: 'minor', label: 'Minor', shortLabel: 'Min', symbolSuffix: 'm', intervals: [0, 3, 7], category: 'triad' },
  { id: 'maj7', label: 'Major 7th', shortLabel: 'Maj7', symbolSuffix: 'maj7', intervals: [0, 4, 7, 11], category: 'extended' },
  { id: 'm7', label: 'Minor 7th', shortLabel: 'm7', symbolSuffix: 'm7', intervals: [0, 3, 7, 10], category: 'extended' },
  { id: '7', label: 'Dominant 7th', shortLabel: '7', symbolSuffix: '7', intervals: [0, 4, 7, 10], category: 'extended' },
  { id: 'sus2', label: 'Sus2', shortLabel: 'Sus2', symbolSuffix: 'sus2', intervals: [0, 2, 7], category: 'extended' },
  { id: 'sus4', label: 'Sus4', shortLabel: 'Sus4', symbolSuffix: 'sus4', intervals: [0, 5, 7], category: 'extended' },
];

export const KEY_OPTIONS: Array<{ root: ChordRoot; label: string }> = [
  { root: 'C', label: 'C Major' },
  { root: 'G', label: 'G Major' },
  { root: 'D', label: 'D Major' },
  { root: 'A', label: 'A Major' },
  { root: 'E', label: 'E Major' },
  { root: 'B', label: 'B Major' },
  { root: 'F', label: 'F Major' },
  { root: 'A#', label: 'Bb Major' },
  { root: 'D#', label: 'Eb Major' },
  { root: 'G#', label: 'Ab Major' },
  { root: 'C#', label: 'Db Major' },
  { root: 'F#', label: 'F# Major' },
];

export function formatRoot(root: ChordRoot): string {
  return DISPLAY_ROOT_MAP[root] ?? root;
}

export function getChordTypeDef(type: ChordType): ChordTypeDefinition {
  return CHORD_TYPES.find((t) => t.id === type) ?? CHORD_TYPES[0];
}

export function rootToSemitone(root: ChordRoot): number {
  return CHROMATIC_ROOTS.indexOf(root);
}

export function semitoneToRoot(semitone: number): ChordRoot {
  const idx = ((semitone % 12) + 12) % 12;
  return CHROMATIC_ROOTS[idx];
}

export function transposeRoot(root: ChordRoot, semitones: number): ChordRoot {
  return semitoneToRoot(rootToSemitone(root) + semitones);
}

export function buildChord(root: ChordRoot, type: ChordType): ChordSpec {
  const def = getChordTypeDef(type);
  const baseSemi = rootToSemitone(root);
  const displayRoot = formatRoot(root);
  const notes = def.intervals.map((iv) => formatRoot(semitoneToRoot(baseSemi + iv)));

  return {
    root,
    type,
    symbol: `${displayRoot}${def.symbolSuffix}`,
    name: `${displayRoot} ${def.label}`,
    notes,
  };
}

export function transposeChord(chord: ChordSpec, semitones: number): ChordSpec {
  if (semitones === 0) return chord;
  return buildChord(transposeRoot(chord.root, semitones), chord.type);
}

export function buildChordMidiNotes(
  root: ChordRoot,
  type: ChordType,
  baseOctave: number,
  includeOctaveRoot = false
): string[] {
  const def = getChordTypeDef(type);
  const baseMidi = (baseOctave + 1) * 12 + rootToSemitone(root);
  const result = def.intervals.map((iv) => midiToScientific(baseMidi + iv));
  if (includeOctaveRoot) {
    result.push(midiToScientific(baseMidi + 12));
  }
  return result;
}

export function midiToScientific(midi: number): string {
  const clamped = Math.max(24, Math.min(96, Math.round(midi)));
  const octave = Math.floor(clamped / 12) - 1;
  const name = CHROMATIC_ROOTS[clamped % 12];
  return `${name}${octave}`;
}

export function getPopularPaletteForKey(keyRoot: ChordRoot): ChordSpec[] {
  const base = rootToSemitone(keyRoot);
  return [
    buildChord(semitoneToRoot(base), 'major'),
    buildChord(semitoneToRoot(base + 2), 'minor'),
    buildChord(semitoneToRoot(base + 4), 'minor'),
    buildChord(semitoneToRoot(base + 5), 'major'),
    buildChord(semitoneToRoot(base + 7), 'major'),
    buildChord(semitoneToRoot(base + 9), 'minor'),
    buildChord(semitoneToRoot(base + 7), '7'),
  ];
}
