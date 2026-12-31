import type {
  GestureKind,
  GestureTriggerEvent,
  HandSide,
  Landmark,
  TrackedHand,
} from '../types/gestures';
import type { InstrumentId } from '../types/instruments';
import {
  LandmarkSmoother,
  TriggerCooldown,
  clamp,
  computePalmCenter,
  distance2D,
  mapRange,
  normalizedDistance,
} from '../utils/gestureSmoothing';
import type { ChordSpec } from './chordEngine';

interface PerHandState {
  smoother: LandmarkSmoother;
  lastPalm: Landmark | null;
  lastTimestamp: number;
  lastChordIndex: number;
  chordHeld: boolean;
  prevPinches: {
    index: boolean;
    middle: boolean;
    ring: boolean;
    pinky: boolean;
  };
  prevFist: boolean;
  strumCooldownUntil: number;
}

function createPerHandState(): PerHandState {
  return {
    smoother: new LandmarkSmoother(0.45),
    lastPalm: null,
    lastTimestamp: 0,
    lastChordIndex: -1,
    chordHeld: false,
    prevPinches: { index: false, middle: false, ring: false, pinky: false },
    prevFist: false,
    strumCooldownUntil: 0,
  };
}

export const CHORD_ZONE_BOUNDS = {
  left: { start: 0.06, end: 0.47 },
  right: { start: 0.53, end: 0.94 },
} as const;

export function getChordZoneIndex(normX: number, count: number): number {
  const half = normX < 0.5 ? CHORD_ZONE_BOUNDS.left : CHORD_ZONE_BOUNDS.right;
  const localT = clamp((normX - half.start) / (half.end - half.start), 0, 0.9999);
  return Math.min(count - 1, Math.max(0, Math.floor(localT * count)));
}

const PINCH_THRESHOLD = 0.34;
const RELEASE_THRESHOLD = 0.45; // Hysteresis prevents noisy flutter
const ZONE_HYSTERESIS = 0.04; // Keeps chord selection steady right on a guide line

/**
 * Pure gesture processing layer independent of React and rendering.
 * Converts 21-landmark MediaPipe predictions into chord selection, full-chord
 * triggers, chord releases, and live drum accents — never individual notes.
 */
export class GestureEngine {
  private hands: Record<HandSide, PerHandState> = {
    Left: createPerHandState(),
    Right: createPerHandState(),
  };
  private cooldown = new TriggerCooldown();

  public resetHand(side: HandSide) {
    this.hands[side] = createPerHandState();
    this.cooldown.resetPrefix(`${side}-`);
  }

  public resetAll() {
    this.hands.Left = createPerHandState();
    this.hands.Right = createPerHandState();
    this.cooldown.reset();
  }

  private isFingerExtended(lm: Landmark[], tipIdx: number, pipIdx: number): boolean {
    const wrist = lm[0];
    return distance2D(lm[tipIdx], wrist) > distance2D(lm[pipIdx], wrist) * 1.12;
  }

  private isThumbExtended(lm: Landmark[]): boolean {
    const palmWidth = Math.max(0.05, distance2D(lm[5], lm[17]));
    return distance2D(lm[4], lm[17]) > palmWidth * 1.18;
  }

  public processLandmarks(
    side: HandSide,
    rawLandmarks: Landmark[],
    confidence: number,
    timestamp: number
  ): TrackedHand {
    const state = this.hands[side];
    const smoothed = state.smoother.smooth(rawLandmarks);
    const palmCenter = computePalmCenter(smoothed);
    const handScale = distance2D(smoothed[0], smoothed[9]);

    let vx = 0;
    let vy = 0;
    if (state.lastPalm && timestamp > state.lastTimestamp) {
      const dt = Math.max(0.008, (timestamp - state.lastTimestamp) / 1000);
      vx = (palmCenter.x - state.lastPalm.x) / dt;
      vy = (palmCenter.y - state.lastPalm.y) / dt;
    }
    const speed = Math.hypot(vx, vy);

    state.lastPalm = palmCenter;
    state.lastTimestamp = timestamp;

    const fingerExtensions = {
      thumb: this.isThumbExtended(smoothed),
      index: this.isFingerExtended(smoothed, 8, 6),
      middle: this.isFingerExtended(smoothed, 12, 10),
      ring: this.isFingerExtended(smoothed, 16, 14),
      pinky: this.isFingerExtended(smoothed, 20, 18),
    };
    const extendedCount = Object.values(fingerExtensions).filter(Boolean).length;

    const pinchDistance = normalizedDistance(smoothed[4], smoothed[8], handScale);
    const pinchMiddleDistance = normalizedDistance(smoothed[4], smoothed[12], handScale);
    const pinchRingDistance = normalizedDistance(smoothed[4], smoothed[16], handScale);
    const pinchPinkyDistance = normalizedDistance(smoothed[4], smoothed[20], handScale);

    const isPinching = state.prevPinches.index
      ? pinchDistance < RELEASE_THRESHOLD
      : pinchDistance < PINCH_THRESHOLD;
    const isFist =
      !fingerExtensions.index &&
      !fingerExtensions.middle &&
      !fingerExtensions.ring &&
      !fingerExtensions.pinky;

    let gesture: GestureKind = 'idle';
    if (isPinching) gesture = 'pinch';
    else if (isFist) gesture = 'fist';
    else if (Math.abs(vy) > 0.72) gesture = vy > 0 ? 'strum-down' : 'strum-up';
    else if (extendedCount >= 4) gesture = 'open-hand';

    return {
      side,
      landmarks: rawLandmarks,
      smoothedLandmarks: smoothed,
      palmCenter,
      palmVelocity: { x: vx, y: vy, speed },
      fingerExtensions,
      extendedCount,
      pinchDistance,
      pinchMiddleDistance,
      pinchRingDistance,
      pinchPinkyDistance,
      isPinching,
      isFist,
      gesture,
      confidence,
      timestamp,
    };
  }

  /**
   * Maps a TrackedHand directly to the 4 chords of the active progression
   * (or live drum accents). Preserves existing smoothing, cooldown, and pinch/strum logic.
   */
  public evaluateChordEvents(
    hand: TrackedHand,
    instrumentId: InstrumentId,
    progressionChords: ChordSpec[],
    mirror = true
  ): GestureTriggerEvent[] {
    const events: GestureTriggerEvent[] = [];
    const state = this.hands[hand.side];
    const now = hand.timestamp;

    const normX = clamp(mirror ? 1 - hand.palmCenter.x : hand.palmCenter.x, 0, 1);
    const normY = clamp(hand.palmCenter.y, 0, 1);
    const velocity = clamp(mapRange(normY, 0.9, 0.16, 0.42, 0.94), 0.3, 0.96);

    const pinchIndex = state.prevPinches.index
      ? hand.pinchDistance < RELEASE_THRESHOLD
      : hand.pinchDistance < PINCH_THRESHOLD;
    const pinchMiddle = state.prevPinches.middle
      ? hand.pinchMiddleDistance < RELEASE_THRESHOLD
      : hand.pinchMiddleDistance < PINCH_THRESHOLD;
    const pinchRing = state.prevPinches.ring
      ? hand.pinchRingDistance < RELEASE_THRESHOLD
      : hand.pinchRingDistance < PINCH_THRESHOLD;
    const pinchPinky = state.prevPinches.pinky
      ? hand.pinchPinkyDistance < RELEASE_THRESHOLD
      : hand.pinchPinkyDistance < PINCH_THRESHOLD;

    // ─── DRUM ACCENTS & FILLS ─────────────────────────────────
    if (instrumentId === 'drums') {
      if (hand.isFist && !state.prevFist && this.cooldown.canFire(`${hand.side}-kick`, 200, now)) {
        events.push({
          hand: hand.side,
          type: 'drumAccent',
          drumPad: 'kick',
          velocity: Math.max(0.72, velocity),
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: 'Fist · Kick accent',
          timestamp: now,
        });
      }
      if (pinchIndex && !state.prevPinches.index && this.cooldown.canFire(`${hand.side}-snare`, 180, now)) {
        events.push({
          hand: hand.side,
          type: 'drumAccent',
          drumPad: 'snare',
          velocity,
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: 'Index pinch · Snare accent',
          timestamp: now,
        });
      }
      if (pinchMiddle && !state.prevPinches.middle && this.cooldown.canFire(`${hand.side}-hh`, 150, now)) {
        events.push({
          hand: hand.side,
          type: 'drumAccent',
          drumPad: 'hihat',
          velocity: 0.72,
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: 'Middle pinch · Hi-Hat',
          timestamp: now,
        });
      }
      if (pinchRing && !state.prevPinches.ring && this.cooldown.canFire(`${hand.side}-ohh`, 190, now)) {
        events.push({
          hand: hand.side,
          type: 'drumAccent',
          drumPad: 'openhat',
          velocity: 0.75,
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: 'Ring pinch · Open HH',
          timestamp: now,
        });
      }
      if (pinchPinky && !state.prevPinches.pinky && this.cooldown.canFire(`${hand.side}-tom`, 190, now)) {
        events.push({
          hand: hand.side,
          type: 'drumAccent',
          drumPad: 'tom',
          velocity: 0.85,
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: 'Pinky pinch · Tom',
          timestamp: now,
        });
      }
      if (hand.palmVelocity.y < -1.15 && hand.extendedCount >= 4 && this.cooldown.canFire(`${hand.side}-crash`, 580, now)) {
        events.push({
          hand: hand.side,
          type: 'drumAccent',
          drumPad: normX < 0.5 ? 'crash' : 'ride',
          velocity: clamp(mapRange(Math.abs(hand.palmVelocity.y), 1.1, 2.4, 0.55, 0.94), 0.5, 0.94),
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: normX < 0.5 ? 'Upward flick · Crash' : 'Upward flick · Ride',
          timestamp: now,
        });
      }
    }

    // ─── UNIVERSAL CHORD-BASED MELODIC INSTRUMENTS ────────────
    else {
      const palette = progressionChords;
      const half = normX < 0.5 ? CHORD_ZONE_BOUNDS.left : CHORD_ZONE_BOUNDS.right;
      const rawPos = clamp((normX - half.start) / (half.end - half.start), 0, 0.9999) * palette.length;
      let chordIndex = Math.min(palette.length - 1, Math.max(0, Math.floor(rawPos)));

      // Small hysteresis deadband prevents flickering when resting on a divider line
      if (state.lastChordIndex >= 0 && state.lastChordIndex < palette.length && chordIndex !== state.lastChordIndex) {
        const edgeDist = Math.abs(rawPos - Math.round(rawPos));
        if (edgeDist < ZONE_HYSTERESIS) {
          chordIndex = state.lastChordIndex;
        }
      }

      const chord = palette[chordIndex];
      const gestureNum = chordIndex + 1;

      // Subtle continuous expression for violin / flute / bass filter brightness
      if (instrumentId === 'violin' || instrumentId === 'flute' || instrumentId === 'bass') {
        events.push({
          hand: hand.side,
          type: 'expression',
          expression: clamp(1 - normY, 0.08, 1),
          velocity,
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: `Chord ${gestureNum} · ${chord.symbol}`,
          timestamp: now,
        });
      }

      // Report chord selection changes smoothly without triggering unwanted noise
      if (chordIndex !== state.lastChordIndex) {
        state.lastChordIndex = chordIndex;
        events.push({
          hand: hand.side,
          type: 'chordSelect',
          chord,
          velocity,
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: `Position ${gestureNum} · ${chord.symbol}`,
          timestamp: now,
        });
      }

      // Guitars respond strongly to natural vertical hand strumming sweeps
      const isGuitar = instrumentId === 'acoustic-guitar' || instrumentId === 'electric-guitar';
      const isStrumDown = hand.palmVelocity.y > 0.7;
      const isStrumUp = hand.palmVelocity.y < -0.7;

      if (isGuitar && (isStrumDown || isStrumUp) && now > state.strumCooldownUntil) {
        state.strumCooldownUntil = now + 320;
        const strumVel = clamp(mapRange(Math.abs(hand.palmVelocity.y), 0.7, 2.2, 0.55, 0.95), 0.5, 0.95);
        events.push({
          hand: hand.side,
          type: 'chordTrigger',
          chord,
          direction: isStrumDown ? 'down' : 'up',
          velocity: strumVel,
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: `${isStrumDown ? 'Down strum' : 'Up strum'} · ${chord.symbol}`,
          timestamp: now,
        });
      }

      // Clean chord trigger on pinch onset (with cooldown to prevent double hits)
      const anyPinchNow = pinchIndex || pinchMiddle;
      const anyPinchPrev = state.prevPinches.index || state.prevPinches.middle;

      if (anyPinchNow && !anyPinchPrev && this.cooldown.canFire(`${hand.side}-chord`, 260, now)) {
        state.chordHeld = true;
        events.push({
          hand: hand.side,
          type: 'chordTrigger',
          chord,
          direction: 'down',
          velocity,
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: `Play · ${chord.name}`,
          timestamp: now,
        });
      } else if (!anyPinchNow && state.chordHeld) {
        state.chordHeld = false;
        events.push({
          hand: hand.side,
          type: 'chordRelease',
          chord,
          velocity: 0,
          normalizedX: normX,
          normalizedY: normY,
          gestureLabel: `Ready · ${chord.symbol}`,
          timestamp: now,
        });
      }
    }

    state.prevPinches = {
      index: pinchIndex,
      middle: pinchMiddle,
      ring: pinchRing,
      pinky: pinchPinky,
    };
    state.prevFist = hand.isFist;

    return events;
  }
}
