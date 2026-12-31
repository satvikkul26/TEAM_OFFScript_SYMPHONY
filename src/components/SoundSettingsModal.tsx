import { X, RotateCcw } from 'lucide-react';
import type { AudioEffectsState } from '../types/studio';

interface SoundSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  effects: AudioEffectsState;
  onUpdate: (patch: Partial<AudioEffectsState>) => void;
  onReset: () => void;
}

export function SoundSettingsModal({
  isOpen,
  onClose,
  effects,
  onUpdate,
  onReset,
}: SoundSettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#22211f]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sound-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md border p-6 shadow-xl"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <span className="micro-label">STUDIO SOUND</span>
            <h2 id="sound-settings-title" className="font-display mt-1 text-[1.6rem] leading-none">
              Sound settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center border hover:opacity-80"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            aria-label="Close sound settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-5">
          {/* Reverb */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[0.875rem] font-medium">Room reverb</span>
              <span className="mono-num text-[0.75rem]" style={{ color: 'var(--text-secondary)' }}>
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
            />
          </div>

          {/* Delay */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[0.875rem] font-medium">Echo / delay</span>
              <span className="mono-num text-[0.75rem]" style={{ color: 'var(--text-secondary)' }}>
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
            />
          </div>

          {/* Camera options */}
          <div className="flex flex-col gap-3 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <label className="flex cursor-pointer items-center gap-2.5 text-[0.8125rem]">
              <input
                type="checkbox"
                checked={effects.showSkeleton}
                onChange={(e) => onUpdate({ showSkeleton: e.target.checked })}
                className="accent-[#777969]"
              />
              Show hand skeleton overlay
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-[0.8125rem]">
              <input
                type="checkbox"
                checked={effects.mirrorCamera}
                onChange={(e) => onUpdate({ mirrorCamera: e.target.checked })}
                className="accent-[#777969]"
              />
              Mirror webcam preview
            </label>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <button type="button" onClick={onReset} className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-[0.8125rem]">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset defaults
          </button>
          <button type="button" onClick={onClose} className="btn-primary px-4 py-1.5 text-[0.8125rem] font-medium">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
