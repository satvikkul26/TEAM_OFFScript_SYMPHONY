import * as Tone from 'tone';
import { createDrums, type DrumHit, type DrumInstrument } from '../instruments/drums';
import { DRUM_BEAT_LIBRARY, getDrumBeatById, type DrumBeatPreset } from './drumBeatLibrary';
import { musicClock, type ClockTick } from './musicClock';

type StepListener = (step: number) => void;

/**
 * Independent, synchronized drum loop sequencer driven exclusively by the shared
 * Tone.Transport clock (`musicClock`).
 * Emits coarse state changes separately from 16th-note step updates so playing
 * drums never forces the entire Studio tree to re-render 8 times per second.
 */
class SymphonyDrumSequencer {
  private kit: DrumInstrument | null = null;
  private gain: Tone.Gain | null = null;
  private activeBeat: DrumBeatPreset = DRUM_BEAT_LIBRARY[0];
  private pendingBeat: DrumBeatPreset | null = null;
  private playing = false;
  private volume = 0.75;
  private muted = false;
  private unsubscribeStep: (() => void) | null = null;
  private unsubscribeBar: (() => void) | null = null;
  private stepListeners = new Set<StepListener>();

  private onStateChange?: (state: {
    playing: boolean;
    activeBeatId: string;
    pendingBeatId: string | null;
  }) => void;

  public setStateListener(cb: typeof this.onStateChange) {
    this.onStateChange = cb;
  }

  public subscribeStep(listener: StepListener): () => void {
    this.stepListeners.add(listener);
    return () => this.stepListeners.delete(listener);
  }

  public init(destination: Tone.ToneAudioNode) {
    if (this.kit && this.gain) return;
    this.gain = new Tone.Gain(this.muted ? 0 : this.volume).connect(destination);
    this.kit = createDrums();
    this.kit.connect(this.gain);

    this.unsubscribeBar = musicClock.onBarBoundary(() => {
      if (this.pendingBeat) {
        this.activeBeat = this.pendingBeat;
        this.pendingBeat = null;
        musicClock.setTimeSignature(this.activeBeat.timeSignature);
        this.emitState();
      }
    });

    this.unsubscribeStep = musicClock.onStep((tick: ClockTick) => {
      if (!this.playing || !this.kit || this.muted) return;
      const step = tick.step % this.activeBeat.stepsPerBar;

      const entries = Object.entries(this.activeBeat.pattern) as Array<[DrumHit, Record<number, number>]>;
      for (const [hit, velMap] of entries) {
        const vel = velMap?.[step];
        if (vel && vel > 0) {
          try {
            // Schedule sequenced hits strictly at the Transport tick timestamp
            this.kit.triggerDrum(hit, vel, tick.time);
          } catch {
            // Safe skip under rapid tempo changes
          }
        }
      }

      if (this.stepListeners.size > 0) {
        Tone.Draw.schedule(() => {
          this.stepListeners.forEach((cb) => cb(step));
        }, tick.time);
      }
    });
  }

  private emitState() {
    this.onStateChange?.({
      playing: this.playing,
      activeBeatId: this.activeBeat.id,
      pendingBeatId: this.pendingBeat?.id ?? null,
    });
  }

  private emitStep(step: number) {
    this.stepListeners.forEach((cb) => cb(step));
  }

  public getActiveBeat(): DrumBeatPreset {
    return this.activeBeat;
  }

  public selectBeat(beatId: string, queueIfPlaying = true) {
    const next = getDrumBeatById(beatId);
    if (this.playing && queueIfPlaying && next.id !== this.activeBeat.id) {
      this.pendingBeat = next;
      this.emitState();
    } else {
      this.pendingBeat = null;
      this.activeBeat = next;
      musicClock.setTimeSignature(next.timeSignature);
      this.emitState();
      this.emitStep(-1);
    }
  }

  public play() {
    if (!this.kit) return;
    this.playing = true;
    musicClock.setTimeSignature(this.activeBeat.timeSignature);
    musicClock.start();
    this.emitState();
    this.emitStep(0);
  }

  public pause() {
    this.playing = false;
    this.emitState();
    this.emitStep(-1);
  }

  public stop() {
    this.playing = false;
    this.pendingBeat = null;
    this.emitState();
    this.emitStep(-1);
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gain && !this.muted) {
      this.gain.gain.rampTo(this.volume, 0.04);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.gain) {
      this.gain.gain.rampTo(muted ? 0 : this.volume, 0.04);
    }
  }

  public triggerAccent(hit: DrumHit, velocity = 0.85) {
    if (!this.kit || this.muted) return;
    // Manual/gesture accents play immediately
    this.kit.triggerDrum(hit, velocity);
  }

  public dispose() {
    this.unsubscribeStep?.();
    this.unsubscribeBar?.();
    this.stepListeners.clear();
    this.kit?.dispose();
    this.gain?.dispose();
    this.kit = null;
    this.gain = null;
  }
}

export const drumSequencer = new SymphonyDrumSequencer();
