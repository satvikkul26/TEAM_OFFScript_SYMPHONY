import type { InstrumentId } from '../types/instruments';
import { getChordTypeDef, midiToScientific, rootToSemitone, type ChordSpec } from './chordEngine';

export interface VoicedChordPlan {
  notes: string[];
  mode: 'simultaneous' | 'strum-down' | 'strum-up' | 'arpeggio' | 'bowed-swell' | 'bass-chord';
  staggerSec: number;
  defaultDuration: string;
}

/**
 * Generates instrument-specific voicings and articulation metadata from the
 * shared chord definition, preserving each instrument's authentic character.
 */
export function voiceChordForInstrument(
  chord: ChordSpec,
  instrumentId: InstrumentId,
  octaveShift = 0,
  strumDirection: 'down' | 'up' = 'down'
): VoicedChordPlan {
  const def = getChordTypeDef(chord.type);
  const rootSemi = rootToSemitone(chord.root);

  switch (instrumentId) {
    case 'acoustic-piano': {
      // Warm two-hand piano voicing: root anchor + upper triad/extension
      const bassOct = Math.max(2, Math.min(4, 3 + octaveShift));
      const trebleOct = bassOct + 1;
      const bassMidi = (bassOct + 1) * 12 + rootSemi;
      const trebleBase = (trebleOct + 1) * 12 + rootSemi;
      const notes = [
        midiToScientific(bassMidi),
        ...def.intervals.map((iv) => midiToScientific(trebleBase + iv)),
      ];
      return {
        notes,
        mode: 'simultaneous',
        staggerSec: 0.005, // subtle human touch
        defaultDuration: '1n',
      };
    }

    case 'electric-piano': {
      // Velvet Rhodes voicing: root + 7th/3rd/5th spread closely in warm middle register
      const baseOct = Math.max(2, Math.min(4, 3 + octaveShift));
      const baseMidi = (baseOct + 1) * 12 + rootSemi;
      const upper = def.intervals.map((iv) => midiToScientific(baseMidi + 12 + iv));
      return {
        notes: [midiToScientific(baseMidi), ...upper],
        mode: 'simultaneous',
        staggerSec: 0.008,
        defaultDuration: '1n',
      };
    }

    case 'acoustic-guitar': {
      // Natural open-guitar voicing spanning 5–6 strings
      const lowOct = Math.max(2, Math.min(4, 2 + octaveShift));
      const lowMidi = (lowOct + 1) * 12 + rootSemi;
      // Keep bass comfortable inside guitar range (E2..D3)
      const adjustedRoot = lowMidi > 50 ? lowMidi - 12 : lowMidi;
      const notes = [
        midiToScientific(adjustedRoot),
        midiToScientific(adjustedRoot + 7),
        ...def.intervals.map((iv) => midiToScientific(adjustedRoot + 12 + iv)),
      ];
      return {
        notes: Array.from(new Set(notes)).slice(0, 6),
        mode: strumDirection === 'up' ? 'strum-up' : 'strum-down',
        staggerSec: 0.024,
        defaultDuration: '1n',
      };
    }

    case 'electric-guitar': {
      // Punchy guitar chord voicing focused on mid clarity (avoids muddy overdrive)
      const lowOct = Math.max(2, Math.min(4, 3 + octaveShift));
      const baseMidi = (lowOct + 1) * 12 + rootSemi;
      const adjusted = baseMidi > 55 ? baseMidi - 12 : baseMidi;
      const notes = [
        midiToScientific(adjusted),
        midiToScientific(adjusted + 7),
        midiToScientific(adjusted + 12),
        ...def.intervals.slice(1).map((iv) => midiToScientific(adjusted + 12 + iv)),
      ];
      return {
        notes: Array.from(new Set(notes)).slice(0, 5),
        mode: strumDirection === 'up' ? 'strum-up' : 'strum-down',
        staggerSec: 0.016,
        defaultDuration: '2n.',
      };
    }

    case 'violin': {
      // Chamber string chord: wide resonant low-to-high bowed voices
      const baseOct = Math.max(3, Math.min(5, 3 + octaveShift));
      const baseMidi = (baseOct + 1) * 12 + rootSemi;
      const notes = def.intervals.map((iv, idx) =>
        midiToScientific(baseMidi + iv + (idx === 0 ? 0 : 12))
      );
      return {
        notes: notes.slice(0, 4),
        mode: 'bowed-swell',
        staggerSec: 0.02,
        defaultDuration: '1n',
      };
    }

    case 'flute': {
      // Concert flute ensemble: gentle staggered breath arpeggio in singing register
      const baseOct = Math.max(4, Math.min(5, 4 + octaveShift));
      const baseMidi = (baseOct + 1) * 12 + rootSemi;
      const notes = def.intervals.map((iv) => midiToScientific(baseMidi + iv));
      return {
        notes: notes.slice(0, 4),
        mode: 'arpeggio',
        staggerSec: 0.06,
        defaultDuration: '2n.',
      };
    }

    case 'bass': {
      // Warm bass chordal anchor: deep fundamental + harmonic fifth & octave color
      const baseOct = Math.max(1, Math.min(3, 2 + octaveShift));
      const baseMidi = (baseOct + 1) * 12 + rootSemi;
      const thirdOrColor = def.intervals[1] ?? 4;
      const fifth = def.intervals[2] ?? 7;
      const notes = [
        midiToScientific(baseMidi),
        midiToScientific(baseMidi + fifth),
        midiToScientific(baseMidi + 12 + thirdOrColor),
      ];
      return {
        notes,
        mode: 'bass-chord',
        staggerSec: 0.045,
        defaultDuration: '2n.',
      };
    }

    default:
      return {
        notes: def.intervals.map((iv) => midiToScientific(48 + rootSemi + iv)),
        mode: 'simultaneous',
        staggerSec: 0.008,
        defaultDuration: '1n',
      };
  }
}
