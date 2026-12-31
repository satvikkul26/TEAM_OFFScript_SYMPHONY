import { X, Check, Hand, Sun, ShieldCheck, Keyboard, RotateCcw } from 'lucide-react';
import type { TrackedHand } from '../types/gestures';

interface CalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  hands: TrackedHand[];
  onStartSession: () => void;
  onReplayTutorial: () => void;
  isCameraActive: boolean;
}

export function CalibrationModal({
  isOpen,
  onClose,
  hands,
  onStartSession,
  onReplayTutorial,
  isCameraActive,
}: CalibrationModalProps) {
  if (!isOpen) return null;

  const leftDetected = hands.some((h) => h.side === 'Left');
  const rightDetected = hands.some((h) => h.side === 'Right');
  const pinchDetected = hands.some((h) => h.isPinching);

  const checks = [
    { label: 'Webcam active', done: isCameraActive },
    { label: 'Left hand visible', done: leftDetected },
    { label: 'Right hand visible', done: rightDetected },
    { label: 'Pinch gesture detected', done: pinchDetected },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#22211f]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calibration-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col gap-5 overflow-y-auto border p-5 shadow-xl md:p-6"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b pb-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <span className="micro-label">STUDIO &amp; GESTURE GUIDE</span>
            <h2 id="calibration-title" className="font-display mt-1 text-[1.65rem] leading-none">
              How Symphony plays chords &amp; rhythm
            </h2>
            <p className="mt-1.5 max-w-xl text-[0.8125rem] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Every melodic instrument triggers full, harmonious chords voiced authentically for its sound—synchronized to one shared tempo clock and 7-beat drum library.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center border hover:opacity-80"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            aria-label="Close gesture guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Hand Readiness Checklist */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {checks.map((c) => (
            <div
              key={c.label}
              className="flex items-center gap-2 border px-3 py-2"
              style={{
                borderColor: c.done ? 'var(--active-olive)' : 'var(--border-subtle)',
                backgroundColor: c.done ? 'var(--active-olive-soft)' : 'var(--bg)',
              }}
            >
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                style={{
                  borderColor: c.done ? 'var(--active-olive)' : 'var(--border)',
                  backgroundColor: c.done ? 'var(--active-olive)' : 'transparent',
                  color: '#FAF9F6',
                }}
              >
                {c.done && <Check className="h-2.5 w-2.5" strokeWidth={2.4} />}
              </span>
              <span className="text-[0.75rem] font-medium">{c.label}</span>
            </div>
          ))}
        </div>

        {/* Setup Essentials (merged from How It Works) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="border p-3.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)' }}>
            <Sun className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} strokeWidth={1.5} />
            <p className="mt-2 text-[0.8125rem] font-medium">Soft front lighting</p>
            <p className="mt-0.5 text-[0.75rem] leading-snug" style={{ color: 'var(--text-muted)' }}>
              Keep light in front of you so MediaPipe tracks both palms and all 21 landmarks smoothly.
            </p>
          </div>
          <div className="border p-3.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)' }}>
            <Hand className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} strokeWidth={1.5} />
            <p className="mt-2 text-[0.8125rem] font-medium">Chords, not single keys</p>
            <p className="mt-0.5 text-[0.75rem] leading-snug" style={{ color: 'var(--text-muted)' }}>
              Each hand gets all 4 chords inside its own half. Move left–right to select; pinch or sweep to play.
            </p>
          </div>
          <div className="border p-3.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)' }}>
            <ShieldCheck className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} strokeWidth={1.5} />
            <p className="mt-2 text-[0.8125rem] font-medium">Entirely local &amp; live</p>
            <p className="mt-0.5 text-[0.75rem] leading-snug" style={{ color: 'var(--text-muted)' }}>
              Camera tracking, audio, and mic monitoring run locally. Zero recording, accounts, or uploads.
            </p>
          </div>
        </div>

        {/* Keyboard Shortcuts */}
        <div className="border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="mb-2.5 flex items-center gap-2">
            <Keyboard className="h-3.5 w-3.5" style={{ color: 'var(--text-secondary)' }} strokeWidth={1.6} />
            <span className="micro-label">KEYBOARD SHORTCUTS</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="flex items-center justify-between border px-3 py-2 text-[0.75rem]" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Instrument 01 chords</span>
              <kbd className="mono-num border px-1.5 py-0.5 text-[10px]" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>1 – 4</kbd>
            </div>
            <div className="flex items-center justify-between border px-3 py-2 text-[0.75rem]" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Instrument 02 chords</span>
              <kbd className="mono-num border px-1.5 py-0.5 text-[10px]" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>Shift + 1 – 4</kbd>
            </div>
            <div className="flex items-center justify-between border px-3 py-2 text-[0.75rem]" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Play / pause drums</span>
              <kbd className="mono-num border px-1.5 py-0.5 text-[10px]" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>Space</kbd>
            </div>
          </div>
        </div>

        {/* Voicing & Gesture Reference Table (merged from How It Works) */}
        <div className="border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <span className="micro-label">VOICING &amp; GESTURE REFERENCE</span>
          <div className="mt-2.5 overflow-x-auto border" style={{ borderColor: 'var(--border)' }}>
            <table className="w-full min-w-[500px] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border)' }}>
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Instrument
                  </th>
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Chord Voicing
                  </th>
                  <th className="px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Trigger Gesture
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Acoustic & Electric Piano', 'Simultaneous two-hand chord voicing', 'Positions 1–4 select · Pinch plays'],
                  ['Acoustic & Electric Guitar', 'Spread chord voicings swept across strings', 'Sweep down/up to strum · Pinch plays'],
                  ['Violin', 'Polyphonic bowed string chord with vibrato', 'Positions 1–4 select · Pinch swells'],
                  ['Flute', 'Airy, gently staggered chord arpeggio', 'Positions 1–4 select · Pinch plays'],
                  ['Bass Guitar', 'Grounded root–fifth–color chord bed', 'Positions 1–4 select · Pinch drops'],
                  ['Drums', '7 common beats synced to shared clock', 'Beat panel loops · Fist/pinch accents'],
                ].map(([inst, voicing, trigger]) => (
                  <tr key={inst} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--surface)' }}>
                    <td className="px-3 py-2 font-medium">{inst}</td>
                    <td className="px-3 py-2" style={{ color: 'var(--text-secondary)' }}>{voicing}</td>
                    <td className="px-3 py-2" style={{ color: 'var(--text-secondary)' }}>{trigger}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t pt-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => {
              onReplayTutorial();
              onClose();
            }}
            className="btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[0.8125rem]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Replay camera tutorial</span>
          </button>

          <div className="flex items-center gap-2">
            {!isCameraActive && (
              <button type="button" onClick={onStartSession} className="btn-secondary px-3.5 py-2 text-[0.8125rem]">
                Enable camera
              </button>
            )}
            <button type="button" onClick={onClose} className="btn-primary px-4 py-2 text-[0.8125rem] font-medium">
              Start playing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
