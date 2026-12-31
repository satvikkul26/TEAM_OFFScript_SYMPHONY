import { Mic, MicOff, Volume2, VolumeX, Headphones } from 'lucide-react';
import type { MicStatus } from '../types/gestures';

interface MicrophoneControlsProps {
  status: MicStatus;
  level: number;
  gain: number;
  muted: boolean;
  errorMessage: string | null;
  onEnable: () => void;
  onDisable: () => void;
  onGainChange: (val: number) => void;
  onToggleMute: () => void;
}

export function MicrophoneControls({
  status,
  level,
  gain,
  muted,
  errorMessage,
  onEnable,
  onDisable,
  onGainChange,
  onToggleMute,
}: MicrophoneControlsProps) {
  const isActive = status === 'active';
  const segments = 20;
  const activeSegments = muted ? 0 : Math.round(level * segments);

  return (
    <section
      className="surface-panel flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between md:gap-6"
      aria-label="Live vocal microphone monitoring"
    >
      {/* Left: label + toggle */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={isActive ? onDisable : onEnable}
          disabled={status === 'requesting'}
          className={`flex h-9 items-center gap-2 border px-3.5 text-[0.8125rem] font-medium transition-colors ${
            isActive ? 'btn-primary' : 'btn-secondary'
          }`}
        >
          {isActive ? <Mic className="h-3.5 w-3.5" strokeWidth={1.6} /> : <MicOff className="h-3.5 w-3.5" strokeWidth={1.6} />}
          <span>
            {status === 'requesting'
              ? 'Requesting…'
              : isActive
                ? 'Vocal mic on'
                : 'Enable vocal mic'}
          </span>
        </button>

        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="micro-label">VOCAL INPUT</span>
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: isActive
                  ? muted
                    ? 'var(--taupe)'
                    : 'var(--active-olive)'
                  : status === 'permission-denied' || status === 'error'
                    ? 'var(--danger)'
                    : 'var(--border)',
              }}
            />
            <span className="mono-num text-[0.6875rem]" style={{ color: 'var(--text-muted)' }}>
              {isActive ? (muted ? 'Muted' : 'Live monitoring') : status === 'permission-denied' ? 'Blocked' : 'Off'}
            </span>
          </div>
          {errorMessage ? (
            <p className="text-[0.75rem]" style={{ color: 'var(--danger)' }}>
              {errorMessage}
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
              <Headphones className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              <span>Sing along live (not recorded). Headphones recommended to avoid feedback.</span>
            </p>
          )}
        </div>
      </div>

      {/* Right: meter + input gain */}
      <div className="flex flex-wrap items-center gap-5">
        {/* Segmented analog-style input meter */}
        <div className="flex flex-col gap-1.5">
          <span className="micro-label !text-[10px]">INPUT LEVEL</span>
          <div className="flex h-3 items-center gap-[3px]" role="meter" aria-valuenow={Math.round(level * 100)} aria-valuemin={0} aria-valuemax={100}>
            {Array.from({ length: segments }).map((_, idx) => {
              const lit = isActive && idx < activeSegments;
              const high = idx >= segments - 4;
              return (
                <span
                  key={idx}
                  className="h-full w-[4px] transition-colors duration-75"
                  style={{
                    backgroundColor: lit
                      ? high
                        ? 'var(--danger)'
                        : 'var(--active-olive)'
                      : 'var(--border-subtle)',
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Vocal input gain */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleMute}
            disabled={!isActive}
            className="flex h-7 w-7 items-center justify-center border transition-opacity disabled:opacity-35"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
            title={muted ? 'Unmute vocal mic' : 'Mute vocal mic'}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" strokeWidth={1.6} /> : <Volume2 className="h-3.5 w-3.5" strokeWidth={1.6} />}
          </button>
          <div className="w-28">
            <div className="mb-0.5 flex items-center justify-between">
              <span className="micro-label !text-[10px]">MIC GAIN</span>
              <span className="mono-num text-[0.6875rem]" style={{ color: 'var(--text-secondary)' }}>
                {Math.round(gain * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.4}
              step={0.02}
              value={gain}
              disabled={!isActive}
              onChange={(e) => onGainChange(parseFloat(e.target.value))}
              className="studio-slider"
              aria-label="Microphone gain"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
