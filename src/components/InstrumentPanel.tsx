import { useState } from 'react';
import { Volume2, VolumeX, ArrowLeftRight, ChevronDown, ChevronUp } from 'lucide-react';
import type { HandAssignment, InstrumentSlotState } from '../types/instruments';
import type { TrackedHand } from '../types/gestures';
import type { DrumHit } from '../instruments/drums';
import type { ChordSpec } from '../services/chordEngine';
import type { ChordProgressionPreset } from '../services/chordProgressions';
import { DRUM_PADS, getInstrumentById } from '../services/instrumentManager';
import { InstrumentSelector } from './InstrumentSelector';
import { GestureVisualizer } from './GestureVisualizer';

interface InstrumentPanelProps {
  slot: InstrumentSlotState;
  progressionChords: [ChordSpec, ChordSpec, ChordSpec, ChordSpec];
  allMoods: ChordProgressionPreset[];
  selectedMoodId: string;
  onSelectMood: (id: string) => void;
  trackedHand: TrackedHand | null;
  mirrorCamera: boolean;
  onSelectInstrument: (id: InstrumentSlotState['instrumentId']) => void;
  onChangeHand: (hand: HandAssignment) => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onSelectChord: (chord: ChordSpec) => void;
  onTriggerChord: (chord: ChordSpec, direction?: 'down' | 'up') => void;
  onTriggerDrum: (pad: DrumHit, velocity?: number) => void;
  onSwapWithOther?: () => void;
}

export function InstrumentPanel({
  slot,
  progressionChords,
  allMoods,
  selectedMoodId,
  onSelectMood,
  trackedHand,
  mirrorCamera,
  onSelectInstrument,
  onChangeHand,
  onVolumeChange,
  onToggleMute,
  onSelectChord,
  onTriggerChord,
  onTriggerDrum,
  onSwapWithOther,
}: InstrumentPanelProps) {
  const [settingsExpanded, setSettingsExpanded] = useState(false);

  const def = getInstrumentById(slot.instrumentId);
  const activeChord = slot.selectedChord;
  const isRecent = Date.now() - slot.lastTriggeredAt < 480;
  const handConnected = trackedHand !== null;
  const currentMood = allMoods.find((m) => m.id === selectedMoodId);

  return (
    <article
      className="surface-panel flex flex-col gap-2 p-2.5"
      aria-label={`${slot.label}: ${def.name}`}
    >
      {/* Utility Row + Instrument Name on its own full-width line (never truncated) */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: handConnected ? 'var(--active-olive)' : 'var(--border)' }}
              title={handConnected ? 'Hand detected' : 'Awaiting hand'}
            />
            <span className="micro-label !text-[9px] shrink-0">
              {slot.hand === 'left' ? 'L' : 'R'}
            </span>
            {currentMood && slot.instrumentId !== 'drums' && (
              <span className="truncate font-mono text-[9px]" style={{ color: 'var(--text-muted)' }}>
                · {currentMood.name}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setSettingsExpanded((v) => !v)}
              className="flex h-6 items-center gap-0.5 border px-1.5 font-mono text-[9px] uppercase tracking-wider transition-colors hover:bg-[var(--bg-subtle)]"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              aria-expanded={settingsExpanded}
            >
              <span>Settings</span>
              {settingsExpanded ? <ChevronUp className="h-2.5 w-2.5" /> : <ChevronDown className="h-2.5 w-2.5" />}
            </button>
            {onSwapWithOther && (
              <button
                type="button"
                onClick={onSwapWithOther}
                className="flex h-6 w-6 items-center justify-center border hover:opacity-80"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                title="Swap instruments"
                aria-label="Swap instruments"
              >
                <ArrowLeftRight className="h-3 w-3" strokeWidth={1.6} />
              </button>
            )}
          </div>
        </div>

        <h2 className="font-display text-[1.15rem] leading-tight">{def.name}</h2>
      </div>

      {/* Primary Playable Surface (always visible!) */}
      {slot.instrumentId === 'drums' ? (
        <div className="grid grid-cols-4 gap-1 lg:grid-cols-2">
          {DRUM_PADS.map((pad) => {
            const active = slot.lastTriggeredChord === pad.shortLabel && isRecent;
            return (
              <button
                key={pad.id}
                type="button"
                onPointerDown={() => onTriggerDrum(pad.id, 0.88)}
                className="flex min-h-[46px] flex-col items-center justify-center border px-1 py-1 text-center transition-colors select-none"
                style={{
                  borderColor: active ? 'var(--active-olive)' : 'var(--border)',
                  backgroundColor: active ? 'var(--active-olive)' : 'var(--bg)',
                  color: active ? '#FAF9F6' : 'var(--text)',
                }}
              >
                <span className="text-[0.6875rem] font-medium leading-tight">{pad.shortLabel}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-1.5 lg:grid-cols-2 lg:gap-2">
          {progressionChords.map((chord, idx) => {
            const isSelected = activeChord.symbol === chord.symbol;
            const isSounding = isSelected && isRecent;
            return (
              <button
                key={`${chord.symbol}-${idx}`}
                type="button"
                onPointerDown={() => {
                  onSelectChord(chord);
                  onTriggerChord(chord, 'down');
                }}
                className="flex min-h-[54px] lg:min-h-[62px] flex-col items-center justify-center border px-1 py-1.5 transition-colors select-none active:scale-[0.98]"
                style={{
                  borderColor: isSounding
                    ? 'var(--active-olive)'
                    : isSelected
                      ? 'var(--accent)'
                      : 'var(--border-subtle)',
                  backgroundColor: isSounding
                    ? 'var(--active-olive)'
                    : isSelected
                      ? 'var(--bg-subtle)'
                      : 'var(--bg)',
                  color: isSounding ? '#FAF9F6' : 'var(--text)',
                }}
              >
                <span className="font-mono text-[8px] uppercase opacity-55">
                  {slot.slotId === 'slot-1' ? idx + 1 : `⇧${idx + 1}`}
                </span>
                <span className="font-display text-[1.25rem] leading-none">{chord.symbol}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Collapsible Instrument Settings Panel (keeps main screen clean & fits 1366x768) */}
      {settingsExpanded && (
        <div
          className="flex flex-col gap-3 border-t pt-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <InstrumentSelector value={slot.instrumentId} onChange={onSelectInstrument} label="INSTRUMENT" />
            {slot.instrumentId !== 'drums' && (
              <div className="flex flex-col gap-1.5">
                <span className="micro-label">MOOD</span>
                <select
                  value={selectedMoodId}
                  onChange={(e) => onSelectMood(e.target.value)}
                  className="w-full border px-3 py-2 text-[0.875rem] font-medium focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--border)',
                    color: 'var(--text)',
                  }}
                >
                  {allMoods.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.chordsLabel})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex border p-0.5"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
              role="group"
              aria-label="Hand assignment"
            >
              {(['left', 'right'] as HandAssignment[]).map((h) => {
                const active = slot.hand === h;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onChangeHand(h)}
                    className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'transparent',
                      color: active ? 'var(--accent-text)' : 'var(--text-muted)',
                    }}
                  >
                    {h === 'left' ? 'L Hand' : 'R Hand'}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-1 items-center gap-2 min-w-[140px]">
              <button
                type="button"
                onClick={onToggleMute}
                className="flex h-7 w-7 shrink-0 items-center justify-center border"
                style={{
                  borderColor: slot.muted ? 'var(--danger)' : 'var(--border)',
                  color: slot.muted ? 'var(--danger)' : 'var(--text-secondary)',
                }}
                aria-label={slot.muted ? 'Unmute instrument' : 'Mute instrument'}
              >
                {slot.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={slot.volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className="studio-slider"
                aria-label={`${slot.label} volume`}
              />
              <span className="mono-num text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                {slot.muted ? 'Mute' : `${Math.round(slot.volume * 100)}%`}
              </span>
            </div>
          </div>

          <GestureVisualizer
            hand={trackedHand}
            mirror={mirrorCamera}
            label={`${slot.hand === 'left' ? 'LEFT' : 'RIGHT'} HAND`}
            compact
          />
        </div>
      )}
    </article>
  );
}
