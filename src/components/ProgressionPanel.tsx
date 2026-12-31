import { Play, Pause, Plus, Pencil, Trash2 } from 'lucide-react';
import type { ChordSpec } from '../services/chordEngine';
import type { ChordProgressionPreset } from '../services/chordProgressions';
import type { CustomMoodPreset } from '../services/customMoods';

interface ProgressionPanelProps {
  allMoods: ChordProgressionPreset[];
  selectedProgressionId: string;
  activeStepIndex: number;
  activePlayedSymbol: string | null;
  isPlaying: boolean;
  jamAlongEnabled: boolean;
  jamBeatInBar: number; // 0..3 when jam along running, -1 otherwise
  onSelectProgression: (id: string) => void;
  onTogglePlay: () => void;
  onToggleJamAlong: () => void;
  onTriggerChordDirect: (chord: ChordSpec) => void;
  onOpenCreateMood: () => void;
  onEditCustomMood: (mood: CustomMoodPreset) => void;
  onDeleteCustomMood: (id: string) => void;
}

export function ProgressionPanel({
  allMoods,
  selectedProgressionId,
  activeStepIndex,
  activePlayedSymbol,
  isPlaying,
  jamAlongEnabled,
  jamBeatInBar,
  onSelectProgression,
  onTogglePlay,
  onToggleJamAlong,
  onTriggerChordDirect,
  onOpenCreateMood,
  onEditCustomMood,
  onDeleteCustomMood,
}: ProgressionPanelProps) {
  const preset = allMoods.find((m) => m.id === selectedProgressionId) ?? allMoods[0];
  const currentIdx = activeStepIndex >= 0 ? activeStepIndex % 4 : 0;
  const nextIdx = (currentIdx + 1) % 4;
  const beatsRemaining = jamBeatInBar >= 0 ? 4 - jamBeatInBar : 4;

  return (
    <section
      className="surface-panel flex flex-col gap-2 p-2.5"
      aria-label="Chord progressions and jam along"
    >
      {/* Compact Header Row: Label + Jam Along + Auto-play */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="micro-label">MOOD &amp; CHORDS</span>

          {jamAlongEnabled && (
            <div
              className="flex items-center gap-2 border px-2 py-0.5 font-mono text-[10px]"
              style={{
                borderColor: 'var(--active-olive)',
                backgroundColor: 'var(--active-olive-soft)',
                color: 'var(--text)',
              }}
              aria-live="polite"
            >
              <span>
                NOW <strong>{preset.chords[currentIdx].symbol}</strong>
              </span>
              <span style={{ color: 'var(--text-muted)' }}>→</span>
              <span>
                NEXT <strong>{preset.chords[nextIdx].symbol}</strong>
              </span>
              <span className="ml-1 border-l pl-2 tabular-nums" style={{ borderColor: 'var(--border)', color: 'var(--active-olive)' }}>
                IN {beatsRemaining}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleJamAlong}
            aria-pressed={jamAlongEnabled}
            className={`flex h-7 items-center gap-1.5 px-2.5 text-[0.75rem] font-medium ${
              jamAlongEnabled ? 'btn-primary' : 'btn-secondary'
            }`}
            title="Keep the beat and highlight current & next chord without auto-playing chords"
          >
            <span>{jamAlongEnabled ? 'Jam along: on' : 'Jam along'}</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className={`flex h-7 items-center gap-1.5 px-3 text-[0.75rem] font-medium ${
              isPlaying ? 'btn-secondary' : 'btn-primary'
            }`}
            style={
              isPlaying
                ? { borderColor: 'var(--active-olive)', color: 'var(--active-olive)' }
                : undefined
            }
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 fill-current" />}
            <span>{isPlaying ? 'Pause loop' : 'Auto-play'}</span>
          </button>
        </div>
      </div>

      {/* Compact Mood Chip Strip (horizontally scrollable on mobile, wraps cleanly on desktop) */}
      <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
        {allMoods.map((item) => {
          const selected = item.id === selectedProgressionId;
          const isCustom = 'isCustom' in item && Boolean((item as CustomMoodPreset).isCustom);
          return (
            <div
              key={item.id}
              className="flex shrink-0 items-center border transition-colors"
              style={{
                borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
                backgroundColor: selected ? 'var(--bg-subtle)' : 'var(--bg)',
              }}
            >
              <button
                type="button"
                onClick={() => onSelectProgression(item.id)}
                className="flex items-center gap-1.5 px-2.5 py-1 text-[0.75rem]"
                title={`${item.name}: ${item.chordsLabel}`}
              >
                {selected && (
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--active-olive)' }} />
                )}
                <span className={selected ? 'font-medium' : ''}>{item.name}</span>
                <span className="hidden font-mono text-[10px] sm:inline" style={{ color: 'var(--text-muted)' }}>
                  {item.chordsLabel}
                </span>
              </button>
              {isCustom && (
                <div className="flex items-center border-l pr-1" style={{ borderColor: 'var(--border-subtle)' }}>
                  <button
                    type="button"
                    onClick={() => onEditCustomMood(item as CustomMoodPreset)}
                    className="p-1 opacity-60 hover:opacity-100"
                    aria-label={`Edit ${item.name}`}
                  >
                    <Pencil className="h-2.5 w-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomMood(item.id)}
                    className="p-1 opacity-60 hover:opacity-100"
                    style={{ color: 'var(--danger)' }}
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 className="h-2.5 w-2.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={onOpenCreateMood}
          className="flex shrink-0 items-center gap-1 whitespace-nowrap border border-dashed px-2.5 py-1 text-[0.75rem] transition-colors hover:bg-[var(--bg-subtle)]"
          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
        >
          <Plus className="h-3 w-3" />
          <span>Create mood</span>
        </button>
      </div>

      {/* Compact 4-Chord Bar (shows Current & Next cue in Jam Along mode) */}
      <div className="grid grid-cols-4 gap-1.5">
        {preset.chords.map((chord, idx) => {
          const isLoopActive = (isPlaying || jamAlongEnabled) && activeStepIndex === idx;
          const isNextCue = jamAlongEnabled && activeStepIndex >= 0 && (activeStepIndex + 1) % 4 === idx;
          const isGestureActive = !isPlaying && !jamAlongEnabled && activePlayedSymbol === chord.symbol;
          const active = isLoopActive || isGestureActive;
          return (
            <button
              key={`${preset.id}-${chord.symbol}-${idx}`}
              type="button"
              onPointerDown={() => onTriggerChordDirect(chord)}
              className="relative flex items-center justify-between border px-3 py-1.5 transition-colors select-none active:scale-[0.99]"
              style={{
                borderColor: active
                  ? 'var(--active-olive)'
                  : isNextCue
                    ? 'var(--accent)'
                    : 'var(--border)',
                borderStyle: isNextCue && !active ? 'dashed' : 'solid',
                backgroundColor: active ? 'var(--active-olive)' : 'var(--surface)',
                color: active ? '#FAF9F6' : 'var(--text)',
              }}
            >
              <span className="font-mono text-[9px] uppercase opacity-60">
                {isLoopActive ? 'NOW' : isNextCue ? 'NEXT' : idx + 1}
              </span>
              <span className="font-display text-[1.25rem] leading-none">{chord.symbol}</span>
              <span className="font-mono text-[9px] opacity-40">{idx + 1}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
