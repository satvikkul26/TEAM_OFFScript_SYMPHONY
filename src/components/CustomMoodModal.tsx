import { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ChordSpec } from '../services/chordEngine';
import { MAJOR_CHORD_OPTIONS, MINOR_CHORD_OPTIONS, type CustomMoodPreset } from '../services/customMoods';
import {
  countSelectedChords,
  findChordSlotIndex,
  isProgressionComplete,
  removeChordFromSlot,
  selectChordIntoSlots,
  swapChordSlots,
} from '../services/chordSelectionManager';
import type { FourChordSlots } from '../services/customChordSet';

interface CustomMoodModalProps {
  isOpen: boolean;
  editingMood: CustomMoodPreset | null;
  onClose: () => void;
  onSave: (name: string, chords: [ChordSpec, ChordSpec, ChordSpec, ChordSpec], existingId?: string) => void;
  onAuditionChord: (chord: ChordSpec) => void;
}

export function CustomMoodModal({
  isOpen,
  editingMood,
  onClose,
  onSave,
  onAuditionChord,
}: CustomMoodModalProps) {
  const [name, setName] = useState('');
  const [slots, setSlots] = useState<FourChordSlots>([null, null, null, null]);
  const [armedSlot, setArmedSlot] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingMood) {
      setName(editingMood.name);
      setSlots([...editingMood.chords] as FourChordSlots);
    } else {
      setName('');
      setSlots([null, null, null, null]);
    }
    setArmedSlot(null);
    setNotice(null);
  }, [editingMood, isOpen]);

  if (!isOpen) return null;

  const selectedCount = countSelectedChords(slots);
  const complete = isProgressionComplete(slots);

  const handleChordClick = (chord: ChordSpec) => {
    const res = selectChordIntoSlots(slots, chord, armedSlot);
    if (res.duplicate) {
      setNotice(`${chord.name} is already added.`);
      window.setTimeout(() => setNotice(null), 2000);
      return;
    }
    setNotice(null);
    setSlots(res.slots);
    onAuditionChord(chord);
    if (armedSlot !== null) setArmedSlot(null);
  };

  const handleSave = () => {
    if (!complete) return;
    onSave(name, slots as [ChordSpec, ChordSpec, ChordSpec, ChordSpec], editingMood?.id);
    onClose();
  };

  const renderChordBtn = (chord: ChordSpec) => {
    const idx = findChordSlotIndex(slots, chord.symbol);
    const isSelected = idx !== -1;
    return (
      <button
        key={chord.symbol}
        type="button"
        onClick={() => handleChordClick(chord)}
        className="flex flex-col items-start justify-between border px-2.5 py-2 text-left transition-colors select-none active:scale-[0.98]"
        style={{
          borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)',
          backgroundColor: isSelected ? 'var(--bg-subtle)' : 'var(--bg)',
          color: 'var(--text)',
        }}
      >
        <div className="flex w-full items-center justify-between gap-1">
          <span className="font-display text-[1.15rem] leading-none">{chord.symbol}</span>
          {isSelected && (
            <span
              className="mono-num px-1 py-0.5 text-[9px] leading-none"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              {idx + 1}
            </span>
          )}
        </div>
        <span className="mt-1 text-[10px] leading-none" style={{ color: 'var(--text-muted)' }}>
          {chord.name}
        </span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#22211f]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-mood-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col gap-4 overflow-y-auto border p-5 shadow-xl md:p-6"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b pb-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <span className="micro-label">CUSTOM MOOD</span>
            <h2 id="custom-mood-title" className="font-display mt-1 text-[1.6rem] leading-none">
              {editingMood ? 'Edit mood' : 'Create a mood'}
            </h2>
            <p className="mt-1 text-[0.8125rem]" style={{ color: 'var(--text-secondary)' }}>
              Pick four chords. It will work with auto-play, hand gestures, and both instruments just like the built-in moods.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center border hover:opacity-80"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mood Name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="custom-mood-name" className="micro-label !text-[10px]">
            MOOD NAME
          </label>
          <input
            id="custom-mood-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            placeholder="e.g. Sunset, Rainy, Late Night…"
            className="border px-3 py-2 text-[0.875rem] focus:outline-none"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          />
        </div>

        {/* 4 Numbered Slots */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="micro-label !text-[10px]">CHORD ORDER · {selectedCount}/4</span>
            {notice ? (
              <span className="text-[0.75rem]" style={{ color: 'var(--danger)' }}>
                {notice}
              </span>
            ) : armedSlot !== null ? (
              <span className="text-[0.75rem]" style={{ color: 'var(--active-olive)' }}>
                Choose a chord to replace slot {armedSlot + 1}
              </span>
            ) : (
              <span className="text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
                Click a slot to replace
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {slots.map((chord, idx) => {
              const armed = armedSlot === idx;
              return (
                <div
                  key={idx}
                  className="flex flex-col border transition-colors"
                  style={{
                    borderColor: armed ? 'var(--accent)' : chord ? 'var(--border)' : 'var(--border-subtle)',
                    borderStyle: chord ? 'solid' : 'dashed',
                    backgroundColor: armed ? 'var(--bg-subtle)' : 'var(--bg)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setArmedSlot((prev) => (prev === idx ? null : idx))}
                    className="flex min-h-[70px] flex-col items-center justify-center px-2 py-2.5"
                  >
                    <span className="font-mono text-[9px] opacity-60">0{idx + 1}</span>
                    {chord ? (
                      <span className="font-display mt-0.5 text-[1.45rem] leading-none">{chord.symbol}</span>
                    ) : (
                      <span className="mt-1 text-[11px] opacity-45">Empty</span>
                    )}
                  </button>
                  {chord && (
                    <div
                      className="flex items-center justify-between border-t px-1.5 py-1"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => setSlots((prev) => swapChordSlots(prev, idx, idx - 1))}
                        className="p-0.5 opacity-60 hover:opacity-100 disabled:opacity-20"
                        aria-label={`Move chord ${idx + 1} left`}
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlots((prev) => removeChordFromSlot(prev, idx))}
                        className="font-mono text-[9px] uppercase opacity-60 hover:opacity-100"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        disabled={idx === 3}
                        onClick={() => setSlots((prev) => swapChordSlots(prev, idx, idx + 1))}
                        className="p-0.5 opacity-60 hover:opacity-100 disabled:opacity-20"
                        aria-label={`Move chord ${idx + 1} right`}
                      >
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 14 Basic Chords (7 Major + 7 Minor) */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="micro-label !text-[10px]">MAJOR CHORDS</span>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {MAJOR_CHORD_OPTIONS.map(renderChordBtn)}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="micro-label !text-[10px]">MINOR CHORDS</span>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {MINOR_CHORD_OPTIONS.map(renderChordBtn)}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <button type="button" onClick={onClose} className="btn-secondary px-4 py-2 text-[0.8125rem]">
            Cancel
          </button>
          <button
            type="button"
            disabled={!complete}
            onClick={handleSave}
            className="btn-primary px-5 py-2 text-[0.8125rem] font-medium disabled:cursor-not-allowed disabled:opacity-40"
          >
            {editingMood ? 'Save changes' : 'Save mood'}
          </button>
        </div>
      </div>
    </div>
  );
}
