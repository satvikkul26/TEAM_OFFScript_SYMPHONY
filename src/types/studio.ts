export interface AudioEffectsState {
  reverbWet: number; // 0 to 1
  delayWet: number; // 0 to 1
  delayTime: '8n' | '4n' | '8n.';
  masterVolume: number; // 0 to 1
  bpm: number; // 50 to 180
  metronomeEnabled: boolean;
  metronomeBeat: number; // 0..3
  pitchShiftSemitones: number; // -6 to +6
  showSkeleton: boolean;
  mirrorCamera: boolean;
}

export type AppView = 'home' | 'studio' | 'instruments';

export type ThemeMode = 'light' | 'dark';
