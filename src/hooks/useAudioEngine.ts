import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioStatus } from '../types/gestures';
import type { InstrumentId } from '../types/instruments';
import type { AudioEffectsState } from '../types/studio';
import type { ChordSpec } from '../services/chordEngine';
import { audioEngine } from '../services/audioEngine';
import type { DrumHit } from '../instruments/drums';

export const DEFAULT_AUDIO_EFFECTS: AudioEffectsState = {
  reverbWet: 0.18,
  delayWet: 0.07,
  delayTime: '8n',
  masterVolume: 0.82,
  bpm: 108,
  metronomeEnabled: false,
  metronomeBeat: -1,
  pitchShiftSemitones: 0,
  showSkeleton: true,
  mirrorCamera: true,
};

export function useAudioEngine(initialSlot1: InstrumentId, initialSlot2: InstrumentId) {
  const [status, setStatus] = useState<AudioStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [effects, setEffects] = useState<AudioEffectsState>(DEFAULT_AUDIO_EFFECTS);
  const [sampleStatuses, setSampleStatuses] = useState<Record<'slot-1' | 'slot-2', 'ready' | 'loading' | 'synth'>>({
    'slot-1': 'synth',
    'slot-2': 'synth',
  });
  const initPromiseRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    audioEngine.setBeatCallback((beat) => {
      setEffects((prev) => ({ ...prev, metronomeBeat: beat }));
    });
    audioEngine.setSampleStatusCallback((slotId, s) => {
      setSampleStatuses((prev) => ({ ...prev, [slotId]: s }));
    });
  }, []);

  const ensureStarted = useCallback(
    async (slot1?: InstrumentId, slot2?: InstrumentId) => {
      if (audioEngine.isReady()) {
        setStatus('ready');
        return;
      }
      if (initPromiseRef.current) {
        return initPromiseRef.current;
      }

      setStatus('starting');
      setErrorMessage(null);

      const promise = audioEngine
        .init(slot1 ?? initialSlot1, slot2 ?? initialSlot2)
        .then(() => {
          audioEngine.setMasterVolume(effects.masterVolume);
          audioEngine.setReverbWet(effects.reverbWet);
          audioEngine.setDelayWet(effects.delayWet);
          audioEngine.setDelayTime(effects.delayTime);
          audioEngine.setBpm(effects.bpm);
          audioEngine.setPitchShift(effects.pitchShiftSemitones);
          setStatus('ready');
        })
        .catch((err) => {
          setStatus('error');
          setErrorMessage(err instanceof Error ? err.message : 'Unable to start audio engine.');
        })
        .finally(() => {
          initPromiseRef.current = null;
        });

      initPromiseRef.current = promise;
      return promise;
    },
    [effects, initialSlot1, initialSlot2]
  );

  const setSlotInstrument = useCallback((slotId: 'slot-1' | 'slot-2', id: InstrumentId) => {
    if (audioEngine.isReady()) {
      audioEngine.setSlotInstrument(slotId, id);
    }
  }, []);

  const setSlotVolume = useCallback((slotId: 'slot-1' | 'slot-2', volume: number) => {
    audioEngine.setSlotVolume(slotId, volume);
  }, []);

  const setSlotMuted = useCallback((slotId: 'slot-1' | 'slot-2', muted: boolean) => {
    audioEngine.setSlotMuted(slotId, muted);
  }, []);

  const triggerChord = useCallback(
    (
      slotId: 'slot-1' | 'slot-2',
      chord: ChordSpec,
      velocity = 0.8,
      octaveShift = 0,
      direction: 'down' | 'up' = 'down',
      time?: number
    ) => {
      audioEngine.triggerChord(slotId, chord, velocity, octaveShift, direction, time);
    },
    []
  );

  const triggerProgressionChord = useCallback((chord: ChordSpec, velocity = 0.72, time?: number) => {
    audioEngine.triggerProgressionChord(chord, velocity, time);
  }, []);

  const triggerDrum = useCallback((slotId: 'slot-1' | 'slot-2', pad: DrumHit, velocity = 0.85) => {
    audioEngine.triggerDrum(slotId, pad, velocity);
  }, []);

  const setExpression = useCallback((slotId: 'slot-1' | 'slot-2', value: number) => {
    audioEngine.setExpression(slotId, value);
  }, []);

  const releaseSlot = useCallback((slotId: 'slot-1' | 'slot-2') => {
    audioEngine.releaseSlot(slotId);
  }, []);

  const releaseAll = useCallback(() => {
    audioEngine.releaseAll();
  }, []);

  const stopEverything = useCallback(() => {
    audioEngine.stopEverything();
    setEffects((prev) => ({ ...prev, metronomeEnabled: false, metronomeBeat: -1 }));
  }, []);

  const updateEffects = useCallback((patch: Partial<AudioEffectsState>) => {
    setEffects((prev) => {
      const next = { ...prev, ...patch };
      if (patch.masterVolume !== undefined) audioEngine.setMasterVolume(patch.masterVolume);
      if (patch.reverbWet !== undefined) audioEngine.setReverbWet(patch.reverbWet);
      if (patch.delayWet !== undefined) audioEngine.setDelayWet(patch.delayWet);
      if (patch.delayTime !== undefined) audioEngine.setDelayTime(patch.delayTime);
      if (patch.bpm !== undefined) audioEngine.setBpm(patch.bpm);
      if (patch.pitchShiftSemitones !== undefined) audioEngine.setPitchShift(patch.pitchShiftSemitones);
      if (patch.metronomeEnabled !== undefined) audioEngine.setMetronome(patch.metronomeEnabled);
      return next;
    });
  }, []);

  const resetControls = useCallback(() => {
    updateEffects({
      reverbWet: DEFAULT_AUDIO_EFFECTS.reverbWet,
      delayWet: DEFAULT_AUDIO_EFFECTS.delayWet,
      delayTime: DEFAULT_AUDIO_EFFECTS.delayTime,
      masterVolume: DEFAULT_AUDIO_EFFECTS.masterVolume,
      bpm: DEFAULT_AUDIO_EFFECTS.bpm,
      pitchShiftSemitones: 0,
      metronomeEnabled: false,
    });
  }, [updateEffects]);

  return {
    status,
    errorMessage,
    effects,
    sampleStatuses,
    ensureStarted,
    setSlotInstrument,
    setSlotVolume,
    setSlotMuted,
    triggerChord,
    triggerProgressionChord,
    triggerDrum,
    setExpression,
    releaseSlot,
    releaseAll,
    stopEverything,
    updateEffects,
    resetControls,
  };
}
