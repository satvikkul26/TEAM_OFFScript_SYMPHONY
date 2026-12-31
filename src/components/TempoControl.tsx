import { Minus, Plus } from 'lucide-react';

interface TempoControlProps {
  bpm: number;
  metronomeEnabled: boolean;
  metronomeBeat: number;
  onBpmChange: (bpm: number) => void;
  onToggleMetronome: () => void;
}

export function TempoControl({
  bpm,
  metronomeEnabled,
  metronomeBeat,
  onBpmChange,
  onToggleMetronome,
}: TempoControlProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-col gap-1">
        <span className="micro-label !text-[10px]">TEMPO</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onBpmChange(Math.max(50, bpm - 2))}
            className="flex h-6 w-6 items-center justify-center border transition-colors hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            aria-label="Decrease tempo"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="mono-num min-w-[3.4rem] text-center text-[0.875rem] font-medium">
            {bpm} <span className="text-[0.625rem]" style={{ color: 'var(--text-muted)' }}>BPM</span>
          </span>
          <button
            type="button"
            onClick={() => onBpmChange(Math.min(180, bpm + 2))}
            className="flex h-6 w-6 items-center justify-center border transition-colors hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            aria-label="Increase tempo"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Tactile metronome toggle + 4-beat indicator */}
      <button
        type="button"
        onClick={onToggleMetronome}
        className={`flex h-9 flex-col items-center justify-center gap-1 border px-2.5 transition-colors ${
          metronomeEnabled ? 'btn-primary' : 'btn-secondary'
        }`}
        aria-pressed={metronomeEnabled}
        title="Toggle metronome click"
      >
        <span className="font-mono text-[9px] uppercase tracking-wider leading-none">
          {metronomeEnabled ? 'Click on' : 'Click'}
        </span>
        <div className="flex items-center gap-1">
          {[0, 1, 2, 3].map((beat) => (
            <span
              key={beat}
              className="h-1 w-1 rounded-full transition-opacity duration-75"
              style={{
                backgroundColor: metronomeEnabled
                  ? metronomeBeat === beat
                    ? 'var(--accent-text)'
                    : 'color-mix(in srgb, var(--accent-text) 35%, transparent)'
                  : 'var(--text-muted)',
                opacity: metronomeEnabled ? 1 : 0.45,
              }}
            />
          ))}
        </div>
      </button>
    </div>
  );
}
