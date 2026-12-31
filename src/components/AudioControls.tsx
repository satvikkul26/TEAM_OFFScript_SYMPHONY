import { RotateCcw, SlidersHorizontal, Volume2, Square } from 'lucide-react';
import type { AudioEffectsState } from '../types/studio';
import { TempoControl } from './TempoControl';

interface AudioControlsProps {
  effects: AudioEffectsState;
  onUpdate: (patch: Partial<AudioEffectsState>) => void;
  onStopAll: () => void;
  onReset: () => void;
  onOpenSettingsModal: () => void;
  onEnsureAudio: () => void;
}

export function AudioControls({
  effects,
  onUpdate,
  onStopAll,
  onReset,
  onOpenSettingsModal,
  onEnsureAudio,
}: AudioControlsProps) {
  return (
    <footer
      className="sticky bottom-0 z-30 border-t px-3 py-2 md:px-6"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--surface) 96%, transparent)',
        borderColor: 'var(--border)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 sm:gap-4">
        {/* Master Output */}
        <div className="flex items-center gap-3">
          <Volume2 className="h-4 w-4 shrink-0" style={{ color: 'var(--text-secondary)' }} strokeWidth={1.6} />
          <div className="w-28 sm:w-32">
            <div className="mb-0.5 flex items-center justify-between">
              <span className="micro-label !text-[10px]">OUTPUT</span>
              <span className="mono-num text-[0.6875rem]" style={{ color: 'var(--text-secondary)' }}>
                {Math.round(effects.masterVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={effects.masterVolume}
              onChange={(e) => onUpdate({ masterVolume: parseFloat(e.target.value) })}
              className="studio-slider"
              aria-label="Master volume"
            />
          </div>
        </div>

        {/* Tempo & Metronome */}
        <TempoControl
          bpm={effects.bpm}
          metronomeEnabled={effects.metronomeEnabled}
          metronomeBeat={effects.metronomeBeat}
          onBpmChange={(bpm) => onUpdate({ bpm })}
          onToggleMetronome={() => {
            onEnsureAudio();
            onUpdate({ metronomeEnabled: !effects.metronomeEnabled });
          }}
        />

        {/* Reverb & Delay */}
        <div className="hidden items-center gap-5 sm:flex">
          <div className="w-24">
            <div className="mb-0.5 flex items-center justify-between">
              <span className="micro-label !text-[10px]">REVERB</span>
              <span className="mono-num text-[0.6875rem]" style={{ color: 'var(--text-secondary)' }}>
                {Math.round(effects.reverbWet * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.75}
              step={0.01}
              value={effects.reverbWet}
              onChange={(e) => onUpdate({ reverbWet: parseFloat(e.target.value) })}
              className="studio-slider"
              aria-label="Reverb amount"
            />
          </div>

          <div className="w-24">
            <div className="mb-0.5 flex items-center justify-between">
              <span className="micro-label !text-[10px]">DELAY</span>
              <span className="mono-num text-[0.6875rem]" style={{ color: 'var(--text-secondary)' }}>
                {Math.round(effects.delayWet * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.55}
              step={0.01}
              value={effects.delayWet}
              onChange={(e) => onUpdate({ delayWet: parseFloat(e.target.value) })}
              className="studio-slider"
              aria-label="Delay amount"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onStopAll}
            className="btn-secondary flex h-8 items-center gap-1.5 px-2.5 text-[0.75rem]"
            title="Stop all loops, drums, and ringing chords"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>Stop all</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettingsModal}
            className="btn-secondary flex h-8 items-center gap-1.5 px-2.5 text-[0.75rem]"
            title="Sound settings"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden md:inline">Sound</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="btn-secondary flex h-8 items-center gap-1.5 px-2.5 text-[0.75rem]"
            title="Reset controls to defaults"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden md:inline">Reset</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
