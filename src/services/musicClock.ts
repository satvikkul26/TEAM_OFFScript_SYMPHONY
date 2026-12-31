import * as Tone from 'tone';

export interface ClockTick {
  bar: number;
  beat: number;
  step: number;
  stepsPerBar: number;
  time: number;
}

type StepListener = (tick: ClockTick) => void;
type BarBoundaryListener = (bar: number, time: number) => void;

/**
 * Single centralized musical clock powered by Tone.Transport.
 * Synchronizes both melodic instruments, chord progression playback,
 * the drum beat sequencer, and the metronome without independent timers.
 */
class SymphonyMusicClock {
  private running = false;
  private stepEventId: number | null = null;
  private totalSteps = 0;
  private stepsPerBar = 16; // 16 for 4/4, 12 for 3/4
  private timeSignature: [number, number] = [4, 4];
  private stepListeners = new Set<StepListener>();
  private barListeners = new Set<BarBoundaryListener>();
  private metronomeEnabled = false;
  private clickHigh: Tone.Synth | null = null;
  private clickLow: Tone.Synth | null = null;

  public attachMetronome(destination: Tone.ToneAudioNode) {
    if (this.clickHigh && this.clickLow) return;
    this.clickHigh = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.045, sustain: 0, release: 0.02 },
      volume: -10,
    }).connect(destination);

    this.clickLow = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.038, sustain: 0, release: 0.02 },
      volume: -14,
    }).connect(destination);
  }

  public onStep(listener: StepListener): () => void {
    this.stepListeners.add(listener);
    return () => this.stepListeners.delete(listener);
  }

  public onBarBoundary(listener: BarBoundaryListener): () => void {
    this.barListeners.add(listener);
    return () => this.barListeners.delete(listener);
  }

  public setBpm(bpm: number) {
    const clamped = Math.max(50, Math.min(180, Math.round(bpm)));
    Tone.getTransport().bpm.rampTo(clamped, 0.06);
  }

  public getBpm(): number {
    return Math.round(Tone.getTransport().bpm.value);
  }

  public setTimeSignature(sig: [number, number]) {
    this.timeSignature = sig;
    this.stepsPerBar = sig[0] === 3 ? 12 : 16;
    Tone.getTransport().timeSignature = sig[0];
  }

  public getTimeSignature(): [number, number] {
    return this.timeSignature;
  }

  public getStepsPerBar(): number {
    return this.stepsPerBar;
  }

  public setMetronome(enabled: boolean) {
    this.metronomeEnabled = enabled;
    if (enabled && !this.running) {
      this.start();
    }
  }

  public isMetronomeEnabled(): boolean {
    return this.metronomeEnabled;
  }

  public isRunning(): boolean {
    return this.running;
  }

  public start() {
    if (this.running) return;
    this.running = true;

    if (this.stepEventId === null) {
      this.stepEventId = Tone.getTransport().scheduleRepeat((time) => {
        const spb = this.stepsPerBar;
        const stepInBar = this.totalSteps % spb;
        const bar = Math.floor(this.totalSteps / spb);
        const beat = Math.floor(stepInBar / 4);

        // Metronome click on quarter-note downbeats
        if (this.metronomeEnabled && stepInBar % 4 === 0) {
          if (stepInBar === 0) {
            this.clickHigh?.triggerAttackRelease('C6', '32n', time, 0.9);
          } else {
            this.clickLow?.triggerAttackRelease('G5', '32n', time, 0.65);
          }
        }

        if (stepInBar === 0) {
          this.barListeners.forEach((cb) => cb(bar, time));
        }

        const tick: ClockTick = { bar, beat, step: stepInBar, stepsPerBar: spb, time };
        this.stepListeners.forEach((cb) => cb(tick));

        this.totalSteps++;
      }, '16n');
    }

    if (Tone.getTransport().state !== 'started') {
      Tone.getTransport().start();
    }
  }

  public pause() {
    this.running = false;
    if (Tone.getTransport().state === 'started') {
      Tone.getTransport().pause();
    }
  }

  public stop() {
    this.running = false;
    this.metronomeEnabled = false;
    this.totalSteps = 0;
    if (Tone.getTransport().state === 'started') {
      Tone.getTransport().stop();
      Tone.getTransport().position = 0;
    }
  }
}

export const musicClock = new SymphonyMusicClock();
