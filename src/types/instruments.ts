import type { ChordSpec } from '../services/chordEngine';

export type InstrumentId =
  | 'acoustic-piano'
  | 'electric-piano'
  | 'acoustic-guitar'
  | 'electric-guitar'
  | 'drums'
  | 'violin'
  | 'flute'
  | 'bass';

export type InstrumentCategory = 'keys' | 'strings' | 'percussion' | 'wind';

export type HandAssignment = 'left' | 'right' | 'either';

export interface InstrumentDefinition {
  id: InstrumentId;
  name: string;
  shortName: string;
  category: InstrumentCategory;
  description: string;
  gestureSummary: string;
  gestureTips: string[];
  voicingStyle: string;
  defaultVolume: number; // 0 to 1
  engineType:
    | 'sampled-piano'
    | 'fm-rhodes'
    | 'pluck-guitar'
    | 'electric-guitar'
    | 'acoustic-drums'
    | 'bowed-violin'
    | 'breath-flute'
    | 'finger-bass';
  engineLabel: string;
  visualType: 'keys' | 'strings' | 'pads' | 'fingerboard' | 'holes' | 'bass-strings';
}

export interface InstrumentSlotState {
  slotId: 'slot-1' | 'slot-2';
  label: string;
  instrumentId: InstrumentId;
  hand: HandAssignment;
  volume: number; // 0 to 1
  muted: boolean;
  octaveShift: number; // -1, 0, 1
  selectedChord: ChordSpec;
  lastTriggeredChord: string | null;
  lastTriggeredAt: number;
  lastVelocity: number;
  activeGestureLabel: string;
  sampleStatus: 'ready' | 'loading' | 'synth';
}

export interface DrumPad {
  id: 'kick' | 'snare' | 'hihat' | 'openhat' | 'tom' | 'crash' | 'ride';
  label: string;
  shortLabel: string;
  gestureHint: string;
}
