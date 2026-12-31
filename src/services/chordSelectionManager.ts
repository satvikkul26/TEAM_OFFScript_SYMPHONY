import type { ChordSpec } from './chordEngine';
import type { FourChordSlots } from './customChordSet';

/**
 * Pure helpers for managing a four-slot custom chord progression.
 * Guarantees clean duplicate prevention, slot replacement, removal, and reordering.
 */
export function findChordSlotIndex(slots: FourChordSlots, symbol: string): number {
  return slots.findIndex((c) => c?.symbol === symbol);
}

export function countSelectedChords(slots: FourChordSlots): number {
  return slots.filter((c): c is ChordSpec => c !== null).length;
}

export function isProgressionComplete(slots: FourChordSlots): boolean {
  return slots.every((c) => c !== null);
}

export function getFilledChords(slots: FourChordSlots): ChordSpec[] {
  return slots.filter((c): c is ChordSpec => c !== null);
}

/**
 * Selects or replaces a chord inside the 4 slots while preventing duplicate chords.
 * If `targetSlot` is provided, replaces that slot; otherwise fills the first empty slot.
 */
export function selectChordIntoSlots(
  slots: FourChordSlots,
  chord: ChordSpec,
  targetSlot: number | null = null
): { slots: FourChordSlots; duplicate: boolean; assignedSlot: number | null } {
  const existingIdx = findChordSlotIndex(slots, chord.symbol);

  // Clicking an already-selected chord while not replacing that exact slot
  if (existingIdx !== -1 && targetSlot !== existingIdx) {
    return { slots, duplicate: true, assignedSlot: existingIdx };
  }

  const next = [...slots] as FourChordSlots;

  if (targetSlot !== null && targetSlot >= 0 && targetSlot < 4) {
    next[targetSlot] = chord;
    return { slots: next, duplicate: false, assignedSlot: targetSlot };
  }

  const emptyIdx = next.findIndex((c) => c === null);
  if (emptyIdx === -1) {
    // All 4 slots full and no specific replacement slot chosen
    return { slots, duplicate: false, assignedSlot: null };
  }

  next[emptyIdx] = chord;
  return { slots: next, duplicate: false, assignedSlot: emptyIdx };
}

export function removeChordFromSlot(slots: FourChordSlots, index: number): FourChordSlots {
  if (index < 0 || index >= 4) return slots;
  const next = [...slots] as FourChordSlots;
  next[index] = null;
  return next;
}

export function swapChordSlots(slots: FourChordSlots, fromIndex: number, toIndex: number): FourChordSlots {
  if (fromIndex < 0 || fromIndex >= 4 || toIndex < 0 || toIndex >= 4 || fromIndex === toIndex) {
    return slots;
  }
  const next = [...slots] as FourChordSlots;
  const temp = next[fromIndex];
  next[fromIndex] = next[toIndex];
  next[toIndex] = temp;
  return next;
}

export function clearAllChordSlots(): FourChordSlots {
  return [null, null, null, null];
}
