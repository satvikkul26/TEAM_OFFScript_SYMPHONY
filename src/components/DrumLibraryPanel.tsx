import { useEffect, useState } from 'react';
import { Play, Pause, Square, Volume2, VolumeX } from 'lucide-react';
import { DRUM_BEAT_LIBRARY } from '../services/drumBeatLibrary';
import { drumSequencer } from '../services/drumSequencer';

interface DrumLibraryPanelProps {
  activeBeatId: string;
  pendingBeatId: string | null;
  isPlaying: boolean;
  volume: number;
  muted: boolean;
  onSelectBeat: (id: string) => void;
  onTogglePlay: () => void;
  onStop: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
}

export function DrumLibraryPanel({
  activeBeatId,
  pendingBeatId,
  isPlaying,
  volume,
  muted,
  onSelectBeat,
  onTogglePlay,
  onStop,
  onVolumeChange,
  onToggleMute,
}: DrumLibraryPanelProps) {
  const [currentStep, setCurrentStep] = useState(-1);

  // Subscribe locally to 16th-note step pulses so playing drums doesn't re-render Studio
  useEffect(() => {
    return drumSequencer.subscribeStep((step) => {
      setCurrentStep(step);
    });
  }, []);

  const activePreset = DRUM_BEAT_LIBRARY.find((b) => b.id === activeBeatId) ?? DRUM_BEAT_LIBRARY[0];

  return (
    <section
      className="surface-panel flex flex-col gap-1.5 p-2.5"
      aria-label="Drum beats"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
          <span className="micro-label">DRUMS</span>
          {pendingBeatId && (
            <span className="micro-label !text-[9px]" style={{ color: 'var(--active-olive)' }}>
              NEXT BAR
            </span>
          )}
          <div className="flex flex-nowrap items-center gap-1 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {DRUM_BEAT_LIBRARY.map((beat) => {
              const isSelected = beat.id === activeBeatId;
              const isQueued = beat.id === pendingBeatId;
              return (
                <button
                  key={beat.id}
                  type="button"
                  onClick={() => onSelectBeat(beat.id)}
                  className="shrink-0 whitespace-nowrap border px-2 py-1 text-[0.75rem] transition-colors"
                  style={{
                    borderColor: isSelected
                      ? 'var(--active-olive)'
                      : isQueued
                        ? 'var(--accent)'
                        : 'var(--border-subtle)',
                    backgroundColor: isSelected ? 'var(--active-olive-soft)' : 'var(--bg)',
                    fontWeight: isSelected ? 500 : 400,
                  }}
                  title={`${beat.name} · ${beat.bpm} BPM`}
                >
                  {beat.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`flex h-7 items-center gap-1.5 px-3 text-[0.75rem] font-medium ${
              isPlaying ? 'btn-secondary' : 'btn-primary'
            }`}
            style={isPlaying ? { borderColor: 'var(--active-olive)', color: 'var(--active-olive)' } : undefined}
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 fill-current" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={onStop}
            className="btn-secondary flex h-7 w-7 items-center justify-center"
            aria-label="Stop drum beat"
            title="Stop drum beat"
          >
            <Square className="h-2.5 w-2.5 fill-current" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-7 w-7 items-center justify-center border"
            style={{
              borderColor: muted ? 'var(--danger)' : 'var(--border)',
              color: muted ? 'var(--danger)' : 'var(--text-secondary)',
            }}
            aria-label={muted ? 'Unmute drums' : 'Mute drums'}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <div className="hidden w-20 sm:block">
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="studio-slider"
              aria-label="Drum beat volume"
            />
          </div>
        </div>
      </div>

      {/* Slim step pulse strip */}
      <div className="flex items-center gap-[3px]" aria-hidden="true">
        {Array.from({ length: activePreset.stepsPerBar }).map((_, idx) => {
          const isDownbeat = idx % 4 === 0;
          const isActiveStep = isPlaying && currentStep === idx;
          return (
            <span
              key={idx}
              className="flex-1 transition-colors duration-75"
              style={{
                height: isDownbeat ? '3.5px' : '2px',
                backgroundColor: isActiveStep
                  ? 'var(--active-olive)'
                  : isDownbeat
                    ? 'var(--border)'
                    : 'var(--border-subtle)',
              }}
            />
          );
        })}
      </div>
    </section>
  );
}
