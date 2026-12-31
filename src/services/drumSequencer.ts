import * as Tone from 'tone';
import { createDrums, type DrumHit, type DrumInstrument } from '../instruments/drums';
import { DRUM_BEAT_LIBRARY, getDrumBeatById, type DrumBeatPreset } from './drumBeatLibrary';
import { musicClock, type ClockTick } from './musicClock';

/**
 * Independent, synchronized drum loop sequencer driven exclusively by the shared
 * Tone.Transport clock (`musicClock`). Switches beats cleanly at bar boundaries.
 */
class SymphonyDrumSequencer {
  private kit: DrumInstrument | null = null;
  private gain: Tone.Gain | null = null;
  private activeBeat: DrumBeatPreset = DRUM_BEAT_LIBRARY[0];
  private pendingBeat: DrumBeatPreset | null = null;
  private playing = false;
  private volume = 0.8;
  private muted = false;
  private unsubscribeStep: (() => void) | null = null;
  private unsubscribeBar: (() => void) | null = null;

  private onStateChange?: (state: {
    playing: boolean;
    activeBeatId: string;
    pendingBeatId: string | null;
    currentStep: number;
  }) => void;

  public setStateListener(cb: typeof this.onStateChange) {
    this.onStateChange = cb;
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
        this.emitState(-1);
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

      Tone.Draw.schedule(() => {
        this.emitState(step);
      }, tick.time);
    });
  }

  private emitState(currentStep: number) {
    this.onStateChange?.({
      playing: this.playing,
      activeBeatId: this.activeBeat.id,
      pendingBeatId: this.pendingBeat?.id ?? null,
      currentStep,
    });
  }

  public getActiveBeat(): DrumBeatPreset {
    return this.activeBeat;
  }

  public selectBeat(beatId: string, queueIfPlaying = true) {
    const next = getDrumBeatById(beatId);
    if (this.playing && queueIfPlaying && next.id !== this.activeBeat.id) {
      this.pendingBeat = next;
      this.emitState(-1);
    } else {
      this.pendingBeat = null;
      this.activeBeat = next;
      musicClock.setTimeSignature(next.timeSignature);
      this.emitState(-1);
    }
  }

  public play() {
    if (!this.kit) return;
    this.playing = true;
    musicClock.setTimeSignature(this.activeBeat.timeSignature);
    musicClock.start();
    this.emitState(0);
  }

  public pause() {
    this.playing = false;
    this.emitState(-1);
  }

  public stop() {
    this.playing = false;
    this.pendingBeat = null;
    this.emitState(-1);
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
    this.kit?.dispose();
    this.gain?.dispose();
    this.kit = null;
    this.gain = null;
  }
}

export const drumSequencer = new SymphonyDrumSequencer();
