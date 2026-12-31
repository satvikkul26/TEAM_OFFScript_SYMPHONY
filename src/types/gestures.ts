import type { ChordSpec } from '../services/chordEngine';

export type HandSide = 'Left' | 'Right';

export interface Landmark {
  x: number;
  y: number;
  z: number;
}

export type GestureKind =
  | 'idle'
  | 'pinch'
  | 'open-hand'
  | 'fist'
  | 'strum-down'
  | 'strum-up';

export interface TrackedHand {
  side: HandSide;
  landmarks: Landmark[];
  smoothedLandmarks: Landmark[];
  palmCenter: Landmark;
  palmVelocity: { x: number; y: number; speed: number };
  fingerExtensions: {
    thumb: boolean;
    index: boolean;
    middle: boolean;
    ring: boolean;
    pinky: boolean;
  };
  extendedCount: number;
  pinchDistance: number;
  pinchMiddleDistance: number;
  pinchRingDistance: number;
  pinchPinkyDistance: number;
  isPinching: boolean;
  isFist: boolean;
  gesture: GestureKind;
  confidence: number;
  timestamp: number;
}

export interface GestureTriggerEvent {
  hand: HandSide;
  type: 'chordSelect' | 'chordTrigger' | 'chordRelease' | 'drumAccent' | 'expression';
  chord?: ChordSpec;
  direction?: 'down' | 'up';
  drumPad?: 'kick' | 'snare' | 'hihat' | 'openhat' | 'tom' | 'crash' | 'ride';
  velocity: number;
  expression?: number;
  normalizedX: number;
  normalizedY: number;
  gestureLabel: string;
  timestamp: number;
}

export type CameraStatus =
  | 'idle'
  | 'initializing'
  | 'loading-model'
  | 'active'
  | 'permission-denied'
  | 'not-found'
  | 'error';

export type AudioStatus = 'idle' | 'starting' | 'ready' | 'error';

export type MicStatus = 'disabled' | 'requesting' | 'active' | 'permission-denied' | 'error';
