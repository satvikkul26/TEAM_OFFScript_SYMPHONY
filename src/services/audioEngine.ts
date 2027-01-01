import * as Tone from 'tone';
import type { InstrumentId } from '../types/instruments';
import { createAcousticPiano, createElectricPiano, type PlayableInstrument } from '../instruments/piano';
import { createAcousticGuitar, createElectricGuitar } from '../instruments/guitar';
import { createDrums, type DrumHit, type DrumInstrument } from '../instruments/drums';
import { createViolin } from '../instruments/violin';
import { createFlute } from '../instruments/flute';
import { createBass } from '../instruments/bass';
import { buildChord, transposeChord, type ChordSpec } from './chordEngine';
import { voiceChordForInstrument } from './instrumentVoicing';
import { musicClock } from './musicClock';
import { drumSequencer } from './drumSequencer';

export interface SlotAudioChannel {
  gain: Tone.Gain;
  instrument: PlayableInstrument;
  instrumentId: InstrumentId;
  volume: number;
  muted: boolean;
}

/**
 * Centralized low-latency Web Audio / Tone.js mixing engine.
 * Runs two independent chord-based instrument channels, the dedicated drum beat
 * sequencer, master reverb/delay effects, limiter, and shared Tone.Transport clock.
 */
class SymphonyAudioEngine {
  private initialized = false;
  private masterGain: Tone.Gain | null = null;
  private masterComp: Tone.Compressor | null = null;
  private limiter: Tone.Limiter | null = null;
  private reverb: Tone.Reverb | null = null;
  private delay: Tone.FeedbackDelay | null = null;
  private pitchShiftSemitones = 0;
  private slots: Record<'slot-1' | 'slot-2', SlotAudioChannel | null> = {
    'slot-1': null,
    'slot-2': null,
  };
  private onBeatCallback?: (beat: number) => void;
  private onSampleStatusCallback?: (slotId: 'slot-1' | 'slot-2', status: 'ready' | 'loading' | 'synth') => void;
  private clockUnsub: (() => void) | null = null;

  public isReady(): boolean {
    return this.initialized;
  }

  public setBeatCallback(cb: (beat: number) => void) {
    this.onBeatCallback = cb;
  }

  public setSampleStatusCallback(cb: (slotId: 'slot-1' | 'slot-2', status: 'ready' | 'loading' | 'synth') => void) {
    this.onSampleStatusCallback = cb;
  }

  public async init(initialSlot1: InstrumentId, initialSlot2: InstrumentId): Promise<void> {
    if (this.initialized) {
      if (Tone.getContext().state !== 'running') {
        await Tone.start();
      }
      // Keep audio engine instruments synced with UI state after returning from other pages
      if (this.slots['slot-1']?.instrumentId !== initialSlot1) {
        this.setSlotInstrument('slot-1', initialSlot1);
      }
      if (this.slots['slot-2']?.instrumentId !== initialSlot2) {
        this.setSlotInstrument('slot-2', initialSlot2);
      }
      return;
    }

    // Use a larger playback audio buffer with lookAhead to prevent dropouts/crackling
    // while MediaPipe hand tracking and React UI share the main thread.
    try {
      const ctx = new Tone.Context({
        latencyHint: 'playback',
        lookAhead: 0.12,
      });
      Tone.setContext(ctx);
    } catch {
      // Fall back to existing context if browser disallows replacing it
    }

    await Tone.start();

    this.limiter = new Tone.Limiter(-2).toDestination();
    this.masterComp = new Tone.Compressor({
      threshold: -16,
      ratio: 2.5,
      attack: 0.015,
      release: 0.18,
    }).connect(this.limiter);
    this.masterGain = new Tone.Gain(0.76).connect(this.masterComp);

    // Subtle warm studio room reverb & synced tape delay (slightly shorter tail for lighter CPU)
    this.reverb = new Tone.Reverb({ decay: 1.8, preDelay: 0.018, wet: 0.16 }).connect(this.masterGain);
    this.delay = new Tone.FeedbackDelay({ delayTime: '8n', feedback: 0.2, wet: 0.06 }).connect(this.reverb);

    // Attach centralized clock metronome & independent drum sequencer
    musicClock.attachMetronome(this.masterGain);
    musicClock.setBpm(108);
    drumSequencer.init(this.masterGain);

    this.clockUnsub = musicClock.onStep((tick) => {
      if (tick.step % 4 === 0 && musicClock.isMetronomeEnabled()) {
        Tone.Draw.schedule(() => {
          this.onBeatCallback?.(tick.beat);
        }, tick.time);
      }
    });

    this.initialized = true;

    this.setSlotInstrument('slot-1', initialSlot1);
    this.setSlotInstrument('slot-2', initialSlot2);
  }

  private buildInstrument(slotId: 'slot-1' | 'slot-2', id: InstrumentId): PlayableInstrument {
    switch (id) {
      case 'acoustic-piano':
        return createAcousticPiano((status) => this.onSampleStatusCallback?.(slotId, status));
      case 'electric-piano':
        this.onSampleStatusCallback?.(slotId, 'synth');
        return createElectricPiano();
      case 'acoustic-guitar':
        this.onSampleStatusCallback?.(slotId, 'synth');
        return createAcousticGuitar();
      case 'electric-guitar':
        this.onSampleStatusCallback?.(slotId, 'synth');
        return createElectricGuitar();
      case 'drums':
        this.onSampleStatusCallback?.(slotId, 'synth');
        return createDrums();
      case 'violin':
        this.onSampleStatusCallback?.(slotId, 'synth');
        return createViolin();
      case 'flute':
        this.onSampleStatusCallback?.(slotId, 'synth');
        return createFlute();
      case 'bass':
        this.onSampleStatusCallback?.(slotId, 'synth');
        return createBass();
    }
  }

  public setSlotInstrument(slotId: 'slot-1' | 'slot-2', id: InstrumentId) {
    if (!this.initialized || !this.delay) return;
    const prev = this.slots[slotId];
    if (prev && prev.instrumentId === id) return;
    const volume = prev ? prev.volume : 0.8;
    const muted = prev ? prev.muted : false;

    if (prev) {
      try {
        prev.instrument.releaseAll();
        prev.instrument.dispose();
        prev.gain.dispose();
      } catch {
        // Safe cleanup
      }
    }

    const gain = new Tone.Gain(muted ? 0 : volume).connect(this.delay);
    const instrument = this.buildInstrument(slotId, id);
    instrument.connect(gain);

    this.slots[slotId] = { gain, instrument, instrumentId: id, volume, muted };
  }

  public setSlotVolume(slotId: 'slot-1' | 'slot-2', volume: number) {
    const channel = this.slots[slotId];
    if (!channel) return;
    channel.volume = Math.max(0, Math.min(1, volume));
    if (!channel.muted) {
      channel.gain.gain.rampTo(channel.volume, 0.04);
    }
  }

  public setSlotMuted(slotId: 'slot-1' | 'slot-2', muted: boolean) {
    const channel = this.slots[slotId];
    if (!channel) return;
    channel.muted = muted;
    channel.gain.gain.rampTo(muted ? 0 : channel.volume, 0.04);
    if (muted) channel.instrument.releaseAll();
  }

  /**
   * Triggers a complete voiced chord tailored to the instrument occupying `slotId`.
   */
  public triggerChord(
    slotId: 'slot-1' | 'slot-2',
    chord: ChordSpec,
    velocity = 0.8,
    octaveShift = 0,
    direction: 'down' | 'up' = 'down',
    time?: number
  ) {
    const channel = this.slots[slotId];
    if (!channel || channel.muted || channel.instrumentId === 'drums') return;

    const finalChord = this.pitchShiftSemitones !== 0
      ? transposeChord(chord, this.pitchShiftSemitones)
      : buildChord(chord.root, chord.type);

    const plan = voiceChordForInstrument(finalChord, channel.instrumentId, octaveShift, direction);

    try {
      channel.instrument.triggerChord(plan, velocity, time);
    } catch {
      // Keep studio responsive under rapid gestures
    }
  }

  /**
   * Plays a chord on the first melodic instrument slot (used by the Progression Bar
   * when both slots could be drums or mixed).
   */
  public triggerProgressionChord(chord: ChordSpec, velocity = 0.72, time?: number) {
    const targetSlot: 'slot-1' | 'slot-2' =
      this.slots['slot-1']?.instrumentId !== 'drums'
        ? 'slot-1'
        : this.slots['slot-2']?.instrumentId !== 'drums'
          ? 'slot-2'
          : 'slot-1';

    if (this.slots[targetSlot]?.instrumentId === 'drums') return;
    this.triggerChord(targetSlot, chord, velocity, 0, 'down', time);
  }

  public triggerDrum(slotId: 'slot-1' | 'slot-2', pad: DrumHit, velocity = 0.85) {
    const channel = this.slots[slotId];
    if (channel && !channel.muted && channel.instrumentId === 'drums') {
      (channel.instrument as DrumInstrument).triggerDrum(pad, velocity);
    } else {
      drumSequencer.triggerAccent(pad, velocity);
    }
  }

  public setExpression(slotId: 'slot-1' | 'slot-2', value: number) {
    this.slots[slotId]?.instrument.setExpression?.(value);
  }

  public releaseSlot(slotId: 'slot-1' | 'slot-2') {
    this.slots[slotId]?.instrument.releaseAll();
  }

  public releaseAll() {
    this.releaseSlot('slot-1');
    this.releaseSlot('slot-2');
  }

  public stopEverything() {
    drumSequencer.stop();
    musicClock.stop();
    this.releaseAll();
    this.onBeatCallback?.(-1);
  }

  public setMasterVolume(vol: number) {
    if (!this.masterGain) return;
    this.masterGain.gain.rampTo(Math.max(0, Math.min(1, vol)), 0.04);
  }

  public setReverbWet(wet: number) {
    if (!this.reverb) return;
    this.reverb.wet.rampTo(Math.max(0, Math.min(0.85, wet)), 0.06);
  }

  public setDelayWet(wet: number) {
    if (!this.delay) return;
    this.delay.wet.rampTo(Math.max(0, Math.min(0.65, wet)), 0.06);
  }

  public setDelayTime(time: '8n' | '4n' | '8n.') {
    if (!this.delay) return;
    this.delay.delayTime.value = time;
  }

  public setPitchShift(semitones: number) {
    this.pitchShiftSemitones = Math.max(-6, Math.min(6, Math.round(semitones)));
  }

  public setBpm(bpm: number) {
    musicClock.setBpm(bpm);
  }

  public setMetronome(enabled: boolean) {
    if (!this.initialized) return;
    musicClock.setMetronome(enabled);
    if (!enabled) this.onBeatCallback?.(-1);
  }

  public getContext(): AudioContext | null {
    if (!this.initialized) return null;
    return Tone.getContext().rawContext as AudioContext;
  }

  public dispose() {
    this.clockUnsub?.();
    this.stopEverything();
    drumSequencer.dispose();
    this.masterComp?.dispose();
    this.masterComp = null;
  }
}

export const audioEngine = new SymphonyAudioEngine();
