import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square, HelpCircle, ArrowLeftRight, Mic, ChevronDown, ChevronUp } from 'lucide-react';
import * as Tone from 'tone';
import type { HandAssignment, InstrumentId, InstrumentSlotState } from '../types/instruments';
import type { TrackedHand } from '../types/gestures';
import type { DrumHit } from '../instruments/drums';
import type { ChordSpec } from '../services/chordEngine';
import { CHORD_PROGRESSIONS, type ChordProgressionPreset } from '../services/chordProgressions';
import {
  buildCustomMood,
  loadCustomMoods,
  saveCustomMoods,
  type CustomMoodPreset,
} from '../services/customMoods';
import { DRUM_BEAT_LIBRARY, getDrumBeatById } from '../services/drumBeatLibrary';
import { drumSequencer } from '../services/drumSequencer';
import { musicClock } from '../services/musicClock';
import { audioEngine } from '../services/audioEngine';
import { DRUM_PADS, getInstrumentById } from '../services/instrumentManager';
import { useAudioEngine } from '../hooks/useAudioEngine';
import { useHandTracking } from '../hooks/useHandTracking';
import { useMicrophone } from '../hooks/useMicrophone';
import { CameraPreview, type ChordFlash } from '../components/CameraPreview';
import { InstrumentPanel } from '../components/InstrumentPanel';
import { ProgressionPanel } from '../components/ProgressionPanel';
import { CustomMoodModal } from '../components/CustomMoodModal';
import { DrumLibraryPanel } from '../components/DrumLibraryPanel';
import { MicrophoneControls } from '../components/MicrophoneControls';
import { AudioControls } from '../components/AudioControls';
import { SoundSettingsModal } from '../components/SoundSettingsModal';
import { CalibrationModal } from '../components/CalibrationModal';

interface StudioProps {
  slot1Instrument: InstrumentId;
  slot2Instrument: InstrumentId;
  onChangeSlot1Instrument: (id: InstrumentId) => void;
  onChangeSlot2Instrument: (id: InstrumentId) => void;
  settingsOpen: boolean;
  onCloseSettings: () => void;
  onOpenSettings: () => void;
  onSessionStateChange: (active: boolean) => void;
}

const TUTORIAL_SEEN_KEY = 'symphony-tutorial-seen';

function readTutorialSeen(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function Studio({
  slot1Instrument,
  slot2Instrument,
  onChangeSlot1Instrument,
  onChangeSlot2Instrument,
  settingsOpen,
  onCloseSettings,
  onOpenSettings,
  onSessionStateChange,
}: StudioProps) {
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'slot-1' | 'slot-2'>('slot-1');
  const [micPanelOpen, setMicPanelOpen] = useState(false);
  const [tutorialActive, setTutorialActive] = useState(() => !readTutorialSeen());
  const [chordFlash, setChordFlash] = useState<ChordFlash | null>(null);
  const flashSeqRef = useRef(0);

  const handleDismissTutorial = useCallback(() => {
    setTutorialActive(false);
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // User-created custom moods live alongside the 4 default moods
  const [customMoods, setCustomMoods] = useState<CustomMoodPreset[]>(() => loadCustomMoods());
  const [moodModalOpen, setMoodModalOpen] = useState(false);
  const [editingMood, setEditingMood] = useState<CustomMoodPreset | null>(null);

  const allMoods = useMemo<ChordProgressionPreset[]>(
    () => [...CHORD_PROGRESSIONS, ...customMoods],
    [customMoods]
  );

  const findMood = useCallback(
    (id: string): ChordProgressionPreset =>
      allMoods.find((m) => m.id === id) ?? CHORD_PROGRESSIONS[0],
    [allMoods]
  );

  const [selectedProgId, setSelectedProgId] = useState<string>(CHORD_PROGRESSIONS[0].id);
  const [slot1MoodId, setSlot1MoodId] = useState<string>(CHORD_PROGRESSIONS[0].id);
  const [slot2MoodId, setSlot2MoodId] = useState<string>(CHORD_PROGRESSIONS[0].id);
  const [pendingProgId, setPendingProgId] = useState<string | null>(null);
  const [progPlaying, setProgPlaying] = useState(false);
  const [jamAlongEnabled, setJamAlongEnabled] = useState(false);
  const [jamBeatInBar, setJamBeatInBar] = useState(-1);
  const [progStepIndex, setProgStepIndex] = useState(-1);
  const [activePlayedSymbol, setActivePlayedSymbol] = useState<string | null>(null);

  const slot1Mood = findMood(slot1MoodId);
  const slot2Mood = findMood(slot2MoodId);

  const [slot1, setSlot1] = useState<InstrumentSlotState>(() => ({
    slotId: 'slot-1',
    label: 'INSTRUMENT 01',
    instrumentId: slot1Instrument,
    hand: 'left',
    volume: getInstrumentById(slot1Instrument).defaultVolume,
    muted: false,
    octaveShift: 0,
    selectedChord: CHORD_PROGRESSIONS[0].chords[0],
    lastTriggeredChord: null,
    lastTriggeredAt: 0,
    lastVelocity: 0.78,
    activeGestureLabel: 'Standby',
    sampleStatus: 'synth',
  }));

  const [slot2, setSlot2] = useState<InstrumentSlotState>(() => ({
    slotId: 'slot-2',
    label: 'INSTRUMENT 02',
    instrumentId: slot2Instrument,
    hand: 'right',
    volume: getInstrumentById(slot2Instrument).defaultVolume,
    muted: false,
    octaveShift: 0,
    selectedChord: CHORD_PROGRESSIONS[0].chords[0],
    lastTriggeredChord: null,
    lastTriggeredAt: 0,
    lastVelocity: 0.78,
    activeGestureLabel: 'Standby',
    sampleStatus: 'synth',
  }));

  const [drumState, setDrumState] = useState({
    playing: false,
    activeBeatId: DRUM_BEAT_LIBRARY[0].id,
    pendingBeatId: null as string | null,
    currentStep: -1,
    volume: 0.8,
    muted: false,
  });

  const audio = useAudioEngine(slot1Instrument, slot2Instrument);
  const mic = useMicrophone();

  // Persist custom moods only (no settings persistence)
  useEffect(() => {
    saveCustomMoods(customMoods);
  }, [customMoods]);

  const triggerFlash = useCallback((symbol: string) => {
    flashSeqRef.current++;
    setChordFlash({ symbol, seq: flashSeqRef.current });
  }, []);

  // Refs avoid stale closures inside Tone.Transport, RAF, and keydown listeners
  const slot1Ref = useRef(slot1);
  const slot2Ref = useRef(slot2);
  const mirrorRef = useRef(audio.effects.mirrorCamera);
  const audioRef = useRef(audio);
  const progPlayingRef = useRef(progPlaying);
  const jamAlongRef = useRef(jamAlongEnabled);
  const selectedProgIdRef = useRef(selectedProgId);
  const slot1MoodIdRef = useRef(slot1MoodId);
  const slot2MoodIdRef = useRef(slot2MoodId);
  const pendingProgIdRef = useRef(pendingProgId);
  const allMoodsRef = useRef(allMoods);
  const drumPlayingRef = useRef(drumState.playing);
  const progBarCounterRef = useRef(0); // Bug 5 fix: ALWAYS start progression on chord 1
  const modalsOpenRef = useRef(false);

  useEffect(() => { slot1Ref.current = slot1; }, [slot1]);
  useEffect(() => { slot2Ref.current = slot2; }, [slot2]);
  useEffect(() => { mirrorRef.current = audio.effects.mirrorCamera; }, [audio.effects.mirrorCamera]);
  useEffect(() => { audioRef.current = audio; }, [audio]);
  useEffect(() => { progPlayingRef.current = progPlaying; }, [progPlaying]);
  useEffect(() => { jamAlongRef.current = jamAlongEnabled; }, [jamAlongEnabled]);
  useEffect(() => { selectedProgIdRef.current = selectedProgId; }, [selectedProgId]);
  useEffect(() => { slot1MoodIdRef.current = slot1MoodId; }, [slot1MoodId]);
  useEffect(() => { slot2MoodIdRef.current = slot2MoodId; }, [slot2MoodId]);
  useEffect(() => { pendingProgIdRef.current = pendingProgId; }, [pendingProgId]);
  useEffect(() => { allMoodsRef.current = allMoods; }, [allMoods]);
  useEffect(() => { drumPlayingRef.current = drumState.playing; }, [drumState.playing]);
  useEffect(() => {
    modalsOpenRef.current = settingsOpen || calibrationOpen || moodModalOpen;
  }, [calibrationOpen, moodModalOpen, settingsOpen]);

  // Bug 1 fix: sync engine instruments when returning from Instruments page even after init
  useEffect(() => {
    if (audioEngine.isReady()) {
      audioEngine.setSlotInstrument('slot-1', slot1Instrument);
      audioEngine.setSlotInstrument('slot-2', slot2Instrument);
    }
  }, [slot1Instrument, slot2Instrument]);

  useEffect(() => {
    drumSequencer.setStateListener((s) => {
      setDrumState((prev) => ({
        ...prev,
        playing: s.playing,
        activeBeatId: s.activeBeatId,
        pendingBeatId: s.pendingBeatId,
        currentStep: s.currentStep,
      }));
    });
    return () => {
      drumSequencer.setStateListener(undefined);
    };
  }, []);

  // Bug 5 fix: progression ALWAYS starts on chord 1 at bar boundary without restarting running drums
  useEffect(() => {
    const unsubBar = musicClock.onBarBoundary((_bar, time) => {
      if (!progPlayingRef.current && !jamAlongRef.current) return;

      if (pendingProgIdRef.current) {
        const nextId = pendingProgIdRef.current;
        pendingProgIdRef.current = null;
        slot1MoodIdRef.current = nextId;
        slot2MoodIdRef.current = nextId;
        setSelectedProgId(nextId);
        setSlot1MoodId(nextId);
        setSlot2MoodId(nextId);
        setPendingProgId(null);
        progBarCounterRef.current = 0;
      }

      const chordIdx = progBarCounterRef.current % 4;
      progBarCounterRef.current++;

      const m1 = allMoodsRef.current.find((m) => m.id === slot1MoodIdRef.current) ?? CHORD_PROGRESSIONS[0];
      const m2 = allMoodsRef.current.find((m) => m.id === slot2MoodIdRef.current) ?? CHORD_PROGRESSIONS[0];
      const c1 = m1.chords[chordIdx];
      const c2 = m2.chords[chordIdx];

      // Auto-play triggers audio; Jam Along mode keeps chords silent for user to play!
      if (progPlayingRef.current) {
        audioRef.current.triggerChord('slot-1', c1, 0.72, 0, 'down', time);
        audioRef.current.triggerChord('slot-2', c2, 0.72, 0, 'down', time);
      }

      Tone.Draw.schedule(() => {
        setProgStepIndex(chordIdx);
        setActivePlayedSymbol(c1.symbol);
        if (progPlayingRef.current) {
          triggerFlash(c1.symbol);
          const now = Date.now();
          setSlot1((prev) =>
            prev.instrumentId === 'drums'
              ? prev
              : { ...prev, selectedChord: c1, lastTriggeredChord: c1.symbol, lastTriggeredAt: now }
          );
          setSlot2((prev) =>
            prev.instrumentId === 'drums'
              ? prev
              : { ...prev, selectedChord: c2, lastTriggeredChord: c2.symbol, lastTriggeredAt: now }
          );
        }
      }, time);
    });

    const unsubStep = musicClock.onStep((tick) => {
      if (!jamAlongRef.current) return;
      if (tick.step % 4 === 0) {
        Tone.Draw.schedule(() => {
          setJamBeatInBar(tick.beat);
        }, tick.time);
      }
    });

    return () => {
      unsubBar();
      unsubStep();
    };
  }, [triggerFlash]);

  useEffect(() => {
    setSlot1((prev) => {
      if (prev.instrumentId === slot1Instrument) return prev;
      audioRef.current.setSlotInstrument('slot-1', slot1Instrument);
      return { ...prev, instrumentId: slot1Instrument, lastTriggeredChord: null };
    });
  }, [slot1Instrument]);

  useEffect(() => {
    setSlot2((prev) => {
      if (prev.instrumentId === slot2Instrument) return prev;
      audioRef.current.setSlotInstrument('slot-2', slot2Instrument);
      return { ...prev, instrumentId: slot2Instrument, lastTriggeredChord: null };
    });
  }, [slot2Instrument]);

  useEffect(() => {
    setSlot1((prev) => ({ ...prev, sampleStatus: audio.sampleStatuses['slot-1'] }));
    setSlot2((prev) => ({ ...prev, sampleStatus: audio.sampleStatuses['slot-2'] }));
  }, [audio.sampleStatuses]);

  const pulseChord = useCallback(
    (slotId: 'slot-1' | 'slot-2', label: string, gestureLabel: string, velocity: number, chord?: ChordSpec) => {
      if (chord) {
        setActivePlayedSymbol(chord.symbol);
        triggerFlash(chord.symbol);
      }
      const updater = (prev: InstrumentSlotState): InstrumentSlotState => ({
        ...prev,
        selectedChord: chord ?? prev.selectedChord,
        lastTriggeredChord: label,
        lastTriggeredAt: Date.now(),
        lastVelocity: velocity,
        activeGestureLabel: gestureLabel,
      });
      if (slotId === 'slot-1') setSlot1(updater);
      else setSlot2(updater);
    },
    [triggerFlash]
  );

  const handleHandsFrame = useCallback(
    (hands: TrackedHand[]) => {
      const engine = trackingRef.current;
      if (!engine) return;
      const s1 = slot1Ref.current;
      const s2 = slot2Ref.current;
      const mirror = mirrorRef.current;
      const a = audioRef.current;
      const slotList: Array<{ slot: InstrumentSlotState; setter: typeof setSlot1 }> = [
        { slot: s1, setter: setSlot1 },
        { slot: s2, setter: setSlot2 },
      ];
      for (const { slot, setter } of slotList) {
        const expectedSide = slot.hand === 'left' ? 'Left' : 'Right';
        const matchedHand = hands.find((h) => h.side === expectedSide);
        if (!matchedHand) {
          if (slot.activeGestureLabel !== 'Awaiting hand') {
            setter((prev) =>
              prev.activeGestureLabel === 'Awaiting hand' ? prev : { ...prev, activeGestureLabel: 'Awaiting hand' }
            );
          }
          continue;
        }

        const slotMoodId = slot.slotId === 'slot-1' ? slot1MoodIdRef.current : slot2MoodIdRef.current;
        const slotMood = allMoodsRef.current.find((m) => m.id === slotMoodId) ?? CHORD_PROGRESSIONS[0];
        const events = engine.evaluateChordEvents(matchedHand, slot.instrumentId, slotMood.chords, mirror);

        for (const ev of events) {
          if (ev.type === 'expression' && ev.expression !== undefined) {
            a.setExpression(slot.slotId, ev.expression);
            continue;
          }

          if (ev.type === 'drumAccent' && ev.drumPad) {
            a.triggerDrum(slot.slotId, ev.drumPad, ev.velocity);
            const padInfo = DRUM_PADS.find((p) => p.id === ev.drumPad);
            pulseChord(slot.slotId, padInfo?.shortLabel ?? ev.drumPad, ev.gestureLabel, ev.velocity);
          } else if (ev.type === 'chordSelect' && ev.chord) {
            setter((prev) => ({
              ...prev,
              selectedChord: ev.chord!,
              activeGestureLabel: ev.gestureLabel,
            }));
          } else if (ev.type === 'chordTrigger' && ev.chord) {
            a.triggerChord(slot.slotId, ev.chord, ev.velocity, 0, ev.direction ?? 'down');
            pulseChord(slot.slotId, ev.chord.symbol, ev.gestureLabel, ev.velocity, ev.chord);
          } else if (ev.type === 'chordRelease') {
            setter((prev) => ({ ...prev, activeGestureLabel: ev.gestureLabel }));
          }
        }
      }
    },
    [pulseChord]
  );

  const tracking = useHandTracking({
    mirror: audio.effects.mirrorCamera,
    onHandsFrame: handleHandsFrame,
  });

  const trackingRef = useRef(tracking.gestureEngine);
  useEffect(() => {
    trackingRef.current = tracking.gestureEngine;
  }, [tracking.gestureEngine]);

  const stopTrackingRef = useRef(tracking.stop);
  useEffect(() => {
    stopTrackingRef.current = tracking.stop;
  }, [tracking.stop]);

  const onSessionStateChangeRef = useRef(onSessionStateChange);
  useEffect(() => {
    onSessionStateChangeRef.current = onSessionStateChange;
  }, [onSessionStateChange]);

  // Bug 4 fix: stop drums, metronome, loops, and tracking whenever leaving Studio
  useEffect(() => {
    return () => {
      stopTrackingRef.current();
      audioEngine.stopEverything();
      onSessionStateChangeRef.current(false);
    };
  }, []);

  const isSessionActive =
    tracking.status === 'active' || tracking.status === 'loading-model' || tracking.status === 'initializing';

  useEffect(() => {
    onSessionStateChange(
      isSessionActive || audio.status === 'ready' || drumState.playing || progPlaying || jamAlongEnabled
    );
  }, [audio.status, drumState.playing, isSessionActive, jamAlongEnabled, onSessionStateChange, progPlaying]);

  const handleStartSession = async () => {
    await audio.ensureStarted(slot1.instrumentId, slot2.instrumentId);
    await tracking.start();
  };

  const handleStopAll = useCallback(() => {
    setProgPlaying(false);
    setJamAlongEnabled(false);
    setJamBeatInBar(-1);
    setProgStepIndex(-1);
    setPendingProgId(null);
    setActivePlayedSymbol(null);
    progBarCounterRef.current = 0;
    audio.stopEverything();
  }, [audio]);

  const handleStopSession = () => {
    tracking.stop();
    handleStopAll();
  };

  const handleSelectInstrument = async (slotId: 'slot-1' | 'slot-2', id: InstrumentId) => {
    await audio.ensureStarted(slot1.instrumentId, slot2.instrumentId);
    audio.setSlotInstrument(slotId, id);
    if (slotId === 'slot-1') {
      onChangeSlot1Instrument(id);
      setSlot1((prev) => ({ ...prev, instrumentId: id, lastTriggeredChord: null }));
    } else {
      onChangeSlot2Instrument(id);
      setSlot2((prev) => ({ ...prev, instrumentId: id, lastTriggeredChord: null }));
    }
  };

  const handleSwapInstruments = () => {
    const id1 = slot1.instrumentId;
    const id2 = slot2.instrumentId;
    onChangeSlot1Instrument(id2);
    onChangeSlot2Instrument(id1);
    audio.setSlotInstrument('slot-1', id2);
    audio.setSlotInstrument('slot-2', id1);
    setSlot1((prev) => ({ ...prev, instrumentId: id2, lastTriggeredChord: null }));
    setSlot2((prev) => ({ ...prev, instrumentId: id1, lastTriggeredChord: null }));
  };

  const handleChangeHand = (slotId: 'slot-1' | 'slot-2', hand: HandAssignment) => {
    const other: HandAssignment = hand === 'left' ? 'right' : 'left';
    if (slotId === 'slot-1') {
      setSlot1((prev) => ({ ...prev, hand }));
      setSlot2((prev) => ({ ...prev, hand: other }));
    } else {
      setSlot2((prev) => ({ ...prev, hand }));
      setSlot1((prev) => ({ ...prev, hand: other }));
    }
  };

  const handleManualChord = useCallback(
    async (slotId: 'slot-1' | 'slot-2', chord: ChordSpec, direction: 'down' | 'up' = 'down') => {
      await audioRef.current.ensureStarted(slot1Ref.current.instrumentId, slot2Ref.current.instrumentId);
      audioRef.current.triggerChord(slotId, chord, 0.82, 0, direction);
      pulseChord(slotId, chord.symbol, `Played · ${chord.symbol}`, 0.82, chord);
    },
    [pulseChord]
  );

  const handleManualDrum = async (slotId: 'slot-1' | 'slot-2', pad: DrumHit, velocity = 0.88) => {
    await audio.ensureStarted(slot1.instrumentId, slot2.instrumentId);
    audio.triggerDrum(slotId, pad, velocity);
    const info = DRUM_PADS.find((p) => p.id === pad);
    pulseChord(slotId, info?.shortLabel ?? pad, `Accent · ${info?.shortLabel ?? pad}`, velocity);
  };

  const handleSelectProgression = (id: string) => {
    const next = findMood(id);
    audio.releaseAll();

    if ((progPlaying || jamAlongEnabled) && id !== selectedProgId) {
      setPendingProgId(id);
    } else {
      setSelectedProgId(id);
      setSlot1MoodId(id);
      setSlot2MoodId(id);
      setPendingProgId(null);
      setSlot1((prev) => ({ ...prev, selectedChord: next.chords[0] }));
      setSlot2((prev) => ({ ...prev, selectedChord: next.chords[0] }));
      setActivePlayedSymbol(null);
    }
  };

  const handleSelectSlotMood = (slotId: 'slot-1' | 'slot-2', moodId: string) => {
    const next = findMood(moodId);
    audio.releaseSlot(slotId);
    if (slotId === 'slot-1') {
      setSlot1MoodId(moodId);
      setSlot1((prev) => ({ ...prev, selectedChord: next.chords[0] }));
    } else {
      setSlot2MoodId(moodId);
      setSlot2((prev) => ({ ...prev, selectedChord: next.chords[0] }));
    }
  };

  const handleSaveCustomMood = (
    name: string,
    chords: [ChordSpec, ChordSpec, ChordSpec, ChordSpec],
    existingId?: string
  ) => {
    const saved = buildCustomMood(name, chords, existingId);
    setCustomMoods((prev) => {
      if (existingId) return prev.map((m) => (m.id === existingId ? saved : m));
      return [...prev, saved];
    });
    audio.releaseAll();
    setSelectedProgId(saved.id);
    setSlot1MoodId(saved.id);
    setSlot2MoodId(saved.id);
    setPendingProgId(null);
    setSlot1((prev) => ({ ...prev, selectedChord: saved.chords[0] }));
    setSlot2((prev) => ({ ...prev, selectedChord: saved.chords[0] }));
    setActivePlayedSymbol(null);
  };

  const handleDeleteCustomMood = (id: string) => {
    const fallback = CHORD_PROGRESSIONS[0];
    setCustomMoods((prev) => prev.filter((m) => m.id !== id));
    if (selectedProgId === id || pendingProgId === id) {
      setSelectedProgId(fallback.id);
      setPendingProgId(null);
    }
    if (slot1MoodId === id) {
      setSlot1MoodId(fallback.id);
      setSlot1((prev) => ({ ...prev, selectedChord: fallback.chords[0] }));
    }
    if (slot2MoodId === id) {
      setSlot2MoodId(fallback.id);
      setSlot2((prev) => ({ ...prev, selectedChord: fallback.chords[0] }));
    }
  };

  const handleToggleProgression = async () => {
    await audio.ensureStarted(slot1.instrumentId, slot2.instrumentId);
    if (progPlaying) {
      setProgPlaying(false);
      setProgStepIndex(-1);
      progBarCounterRef.current = 0;
    } else {
      // Turn off jam-along mode so auto-play takes over cleanly on Chord 1
      setJamAlongEnabled(false);
      setJamBeatInBar(-1);
      progBarCounterRef.current = 0;
      setProgStepIndex(-1);
      setProgPlaying(true);
      if (!musicClock.isRunning()) {
        musicClock.start();
      }
    }
  };

  const handleToggleJamAlong = async () => {
    await audio.ensureStarted(slot1.instrumentId, slot2.instrumentId);
    if (jamAlongEnabled) {
      setJamAlongEnabled(false);
      setJamBeatInBar(-1);
      setProgStepIndex(-1);
      progBarCounterRef.current = 0;
    } else {
      // Stop auto-play chords so user plays them manually by gesture or keyboard
      setProgPlaying(false);
      progBarCounterRef.current = 0;
      setProgStepIndex(0);
      setJamBeatInBar(0);
      setJamAlongEnabled(true);
      if (!drumPlayingRef.current) {
        drumSequencer.play();
      }
      if (!musicClock.isRunning()) {
        musicClock.start();
      }
    }
  };

  const handleToggleDrums = useCallback(async () => {
    await audioRef.current.ensureStarted(slot1Ref.current.instrumentId, slot2Ref.current.instrumentId);
    if (drumPlayingRef.current) {
      drumSequencer.pause();
    } else {
      drumSequencer.play();
    }
  }, []);

  const handleSelectBeat = (beatId: string) => {
    const preset = getDrumBeatById(beatId);
    drumSequencer.selectBeat(beatId, true);
    if (!drumState.playing) {
      audio.updateEffects({ bpm: preset.bpm });
    }
  };

  const handleResetAll = () => {
    handleStopAll();
    audio.resetControls();
    drumSequencer.setVolume(0.8);
    drumSequencer.setMuted(false);
    setDrumState((prev) => ({ ...prev, volume: 0.8, muted: false }));
    audio.setSlotVolume('slot-1', getInstrumentById(slot1.instrumentId).defaultVolume);
    audio.setSlotVolume('slot-2', getInstrumentById(slot2.instrumentId).defaultVolume);
    audio.setSlotMuted('slot-1', false);
    audio.setSlotMuted('slot-2', false);
    setSlot1((prev) => ({ ...prev, volume: getInstrumentById(prev.instrumentId).defaultVolume, muted: false }));
    setSlot2((prev) => ({ ...prev, volume: getInstrumentById(prev.instrumentId).defaultVolume, muted: false }));
  };

  // Phase 3 #1: Keyboard shortcuts (event.code, ignores typing / modals / repeat, prevents Space button clicks)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || modalsOpenRef.current || e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleDrums();
        return;
      }

      const digitMap: Record<string, number> = {
        Digit1: 0,
        Digit2: 1,
        Digit3: 2,
        Digit4: 3,
      };
      const idx = digitMap[e.code];
      if (idx === undefined) return;

      e.preventDefault();
      const targetSlot: 'slot-1' | 'slot-2' = e.shiftKey ? 'slot-2' : 'slot-1';
      const moodId = targetSlot === 'slot-1' ? slot1MoodIdRef.current : slot2MoodIdRef.current;
      const mood = allMoodsRef.current.find((m) => m.id === moodId) ?? CHORD_PROGRESSIONS[0];
      const chord = mood.chords[idx];
      if (chord) {
        handleManualChord(targetSlot, chord, 'down');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleManualChord, handleToggleDrums]);

  const leftHand = tracking.trackedHands.find((h) => h.side === 'Left') ?? null;
  const rightHand = tracking.trackedHands.find((h) => h.side === 'Right') ?? null;

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col">
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-2 px-3 py-2 md:px-5">
        {/* Compact Studio Header */}
        <header
          className="flex flex-wrap items-center justify-between gap-2 border-b pb-2"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-[1.45rem] leading-none">Symphony Studio</h1>
            <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor:
                    tracking.status === 'active'
                      ? 'var(--active-olive)'
                      : tracking.status === 'permission-denied' || tracking.status === 'error'
                        ? 'var(--danger)'
                        : 'var(--border)',
                }}
              />
              CAM
            </span>
            <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor:
                    mic.status === 'active'
                      ? mic.muted
                        ? 'var(--taupe)'
                        : 'var(--active-olive)'
                      : 'var(--border)',
                }}
              />
              MIC
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMicPanelOpen((v) => !v)}
              className="btn-secondary flex h-8 items-center gap-1 px-2.5 text-[0.75rem]"
              aria-expanded={micPanelOpen}
              title="Toggle vocal microphone panel"
            >
              <Mic className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Mic</span>
              {micPanelOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
            <button
              type="button"
              onClick={() => setCalibrationOpen(true)}
              className="btn-secondary flex h-8 items-center gap-1 px-2.5 text-[0.75rem]"
            >
              <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden sm:inline">Guide</span>
            </button>
            <button
              type="button"
              onClick={handleSwapInstruments}
              className="btn-secondary flex h-8 items-center gap-1 px-2.5 text-[0.75rem]"
              title="Swap instruments between left and right zones"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
            {isSessionActive ? (
              <button
                type="button"
                onClick={handleStopSession}
                className="btn-secondary flex h-8 items-center gap-1.5 px-3 text-[0.75rem] font-medium"
                style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                <span>Stop cam</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartSession}
                className="btn-primary flex h-8 items-center gap-1.5 px-3 text-[0.75rem] font-medium"
              >
                <Play className="h-2.5 w-2.5 fill-current" />
                <span>Start camera</span>
              </button>
            )}
          </div>
        </header>

        {/* Collapsible Vocal Microphone Panel */}
        {micPanelOpen && (
          <MicrophoneControls
            status={mic.status}
            level={mic.level}
            gain={mic.gain}
            muted={mic.muted}
            errorMessage={mic.errorMessage}
            onEnable={async () => {
              await audio.ensureStarted(slot1.instrumentId, slot2.instrumentId);
              await mic.enable();
            }}
            onDisable={mic.disable}
            onGainChange={mic.setGain}
            onToggleMute={mic.toggleMute}
          />
        )}

        {/* Primary Stage:
            Desktop (lg+): Symmetrical 3-column stage [Instrument 01 | BIG CENTERED CAMERA | Instrument 02]
            Mobile (<md): Big centered camera on top -> 2-tab switcher -> active Instrument panel */}
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-[216px_minmax(0,1fr)_216px] xl:grid-cols-[252px_minmax(0,1fr)_252px] lg:items-start">
          {/* Center Column on Desktop / Big Full-Width Top on Mobile & Tablet */}
          <div className="order-1 mx-auto w-full max-w-[780px] md:col-span-2 lg:col-span-1 lg:order-2 lg:flex lg:justify-center lg:max-w-none">
            <CameraPreview
              videoRef={tracking.videoRef}
              status={tracking.status}
              errorMessage={tracking.errorMessage}
              hands={tracking.trackedHands}
              fps={tracking.fps}
              showSkeleton={audio.effects.showSkeleton}
              mirrorCamera={audio.effects.mirrorCamera}
              onToggleSkeleton={() => audio.updateEffects({ showSkeleton: !audio.effects.showSkeleton })}
              onToggleMirror={() => audio.updateEffects({ mirrorCamera: !audio.effects.mirrorCamera })}
              onStartSession={handleStartSession}
              slot1Label={getInstrumentById(slot1.instrumentId).shortName}
              slot2Label={getInstrumentById(slot2.instrumentId).shortName}
              slot1Hand={slot1.hand}
              slot2Hand={slot2.hand}
              slot1Chords={slot1Mood.chords}
              slot2Chords={slot2Mood.chords}
              chordFlash={chordFlash}
              tutorialActive={tutorialActive}
              onDismissTutorial={handleDismissTutorial}
            />
          </div>

          {/* Mobile 2-Tab Switcher (between Camera and Instrument panels on phones) */}
          <div
            className="order-2 grid grid-cols-2 border p-0.5 md:hidden"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
            role="tablist"
            aria-label="Instrument panels"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'slot-1'}
              onClick={() => setMobileTab('slot-1')}
              className="py-2 font-mono text-[10px] uppercase tracking-wider"
              style={{
                backgroundColor: mobileTab === 'slot-1' ? 'var(--accent)' : 'transparent',
                color: mobileTab === 'slot-1' ? 'var(--accent-text)' : 'var(--text-muted)',
              }}
            >
              01 · {getInstrumentById(slot1.instrumentId).shortName}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'slot-2'}
              onClick={() => setMobileTab('slot-2')}
              className="py-2 font-mono text-[10px] uppercase tracking-wider"
              style={{
                backgroundColor: mobileTab === 'slot-2' ? 'var(--accent)' : 'transparent',
                color: mobileTab === 'slot-2' ? 'var(--accent-text)' : 'var(--text-muted)',
              }}
            >
              02 · {getInstrumentById(slot2.instrumentId).shortName}
            </button>
          </div>

          {/* Left Rail on Desktop: Instrument 01 */}
          <div className={`order-3 lg:order-1 ${mobileTab === 'slot-1' ? 'block' : 'hidden md:block'}`}>
            <InstrumentPanel
              slot={slot1}
              progressionChords={slot1Mood.chords}
              allMoods={allMoods}
              selectedMoodId={slot1MoodId}
              onSelectMood={(id) => handleSelectSlotMood('slot-1', id)}
              trackedHand={slot1.hand === 'left' ? leftHand : rightHand}
              mirrorCamera={audio.effects.mirrorCamera}
              onSelectInstrument={(id) => handleSelectInstrument('slot-1', id)}
              onChangeHand={(h) => handleChangeHand('slot-1', h)}
              onVolumeChange={(vol) => {
                audio.setSlotVolume('slot-1', vol);
                setSlot1((prev) => ({ ...prev, volume: vol }));
              }}
              onToggleMute={() => {
                const next = !slot1.muted;
                audio.setSlotMuted('slot-1', next);
                setSlot1((prev) => ({ ...prev, muted: next }));
              }}
              onSelectChord={(chord) => setSlot1((prev) => ({ ...prev, selectedChord: chord }))}
              onTriggerChord={(chord, dir) => handleManualChord('slot-1', chord, dir)}
              onTriggerDrum={(pad, vel) => handleManualDrum('slot-1', pad, vel)}
              onSwapWithOther={handleSwapInstruments}
            />
          </div>

          {/* Right Rail on Desktop: Instrument 02 */}
          <div className={`order-4 lg:order-3 ${mobileTab === 'slot-2' ? 'block' : 'hidden md:block'}`}>
            <InstrumentPanel
              slot={slot2}
              progressionChords={slot2Mood.chords}
              allMoods={allMoods}
              selectedMoodId={slot2MoodId}
              onSelectMood={(id) => handleSelectSlotMood('slot-2', id)}
              trackedHand={slot2.hand === 'left' ? leftHand : rightHand}
              mirrorCamera={audio.effects.mirrorCamera}
              onSelectInstrument={(id) => handleSelectInstrument('slot-2', id)}
              onChangeHand={(h) => handleChangeHand('slot-2', h)}
              onVolumeChange={(vol) => {
                audio.setSlotVolume('slot-2', vol);
                setSlot2((prev) => ({ ...prev, volume: vol }));
              }}
              onToggleMute={() => {
                const next = !slot2.muted;
                audio.setSlotMuted('slot-2', next);
                setSlot2((prev) => ({ ...prev, muted: next }));
              }}
              onSelectChord={(chord) => setSlot2((prev) => ({ ...prev, selectedChord: chord }))}
              onTriggerChord={(chord, dir) => handleManualChord('slot-2', chord, dir)}
              onTriggerDrum={(pad, vel) => handleManualDrum('slot-2', pad, vel)}
              onSwapWithOther={handleSwapInstruments}
            />
          </div>
        </div>

        {/* Full-Width Compact Progression & Jam Along Bar */}
        <ProgressionPanel
          allMoods={allMoods}
          selectedProgressionId={pendingProgId ?? selectedProgId}
          activeStepIndex={progStepIndex}
          activePlayedSymbol={activePlayedSymbol}
          isPlaying={progPlaying}
          jamAlongEnabled={jamAlongEnabled}
          jamBeatInBar={jamBeatInBar}
          onSelectProgression={handleSelectProgression}
          onTogglePlay={handleToggleProgression}
          onToggleJamAlong={handleToggleJamAlong}
          onTriggerChordDirect={async (chord) => {
            await audio.ensureStarted(slot1.instrumentId, slot2.instrumentId);
            audio.triggerProgressionChord(chord, 0.8);
            setActivePlayedSymbol(chord.symbol);
            triggerFlash(chord.symbol);
          }}
          onOpenCreateMood={() => {
            setEditingMood(null);
            setMoodModalOpen(true);
          }}
          onEditCustomMood={(mood) => {
            setEditingMood(mood);
            setMoodModalOpen(true);
          }}
          onDeleteCustomMood={handleDeleteCustomMood}
        />

        {/* Compact Drum Beat Strip (stays right above the fold on 1366x768) */}
        <DrumLibraryPanel
          activeBeatId={drumState.activeBeatId}
          pendingBeatId={drumState.pendingBeatId}
          isPlaying={drumState.playing}
          currentStep={drumState.currentStep}
          volume={drumState.volume}
          muted={drumState.muted}
          onSelectBeat={handleSelectBeat}
          onTogglePlay={handleToggleDrums}
          onStop={() => drumSequencer.stop()}
          onVolumeChange={(vol) => {
            drumSequencer.setVolume(vol);
            setDrumState((prev) => ({ ...prev, volume: vol }));
          }}
          onToggleMute={() => {
            const next = !drumState.muted;
            drumSequencer.setMuted(next);
            setDrumState((prev) => ({ ...prev, muted: next }));
          }}
        />
      </main>

      <AudioControls
        effects={audio.effects}
        onUpdate={audio.updateEffects}
        onStopAll={handleStopAll}
        onReset={handleResetAll}
        onOpenSettingsModal={onOpenSettings}
        onEnsureAudio={() => audio.ensureStarted(slot1.instrumentId, slot2.instrumentId)}
      />

      <CustomMoodModal
        isOpen={moodModalOpen}
        editingMood={editingMood}
        onClose={() => {
          setMoodModalOpen(false);
          setEditingMood(null);
        }}
        onSave={handleSaveCustomMood}
        onAuditionChord={async (chord) => {
          await audio.ensureStarted(slot1.instrumentId, slot2.instrumentId);
          audio.triggerProgressionChord(chord, 0.75);
          triggerFlash(chord.symbol);
        }}
      />

      <SoundSettingsModal
        isOpen={settingsOpen}
        onClose={onCloseSettings}
        effects={audio.effects}
        onUpdate={audio.updateEffects}
        onReset={handleResetAll}
      />

      <CalibrationModal
        isOpen={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
        hands={tracking.trackedHands}
        isCameraActive={tracking.status === 'active'}
        onStartSession={handleStartSession}
        onReplayTutorial={() => setTutorialActive(true)}
      />
    </div>
  );
}
