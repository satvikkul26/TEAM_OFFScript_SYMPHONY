import type { InstrumentDefinition, InstrumentId } from '../types/instruments';
import { INSTRUMENT_LIBRARY } from '../services/instrumentManager';

interface InstrumentSelectorProps {
  value: InstrumentId;
  onChange: (id: InstrumentId) => void;
  label?: string;
}

export function InstrumentSelector({ value, onChange, label }: InstrumentSelectorProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <span className="micro-label">{label}</span>}
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as InstrumentId)}
          className="w-full appearance-none border px-3 py-2 pr-8 text-[0.875rem] font-medium transition-colors focus:outline-none"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--border)',
            color: 'var(--text)',
          }}
        >
          {INSTRUMENT_LIBRARY.map((inst: InstrumentDefinition) => (
            <option key={inst.id} value={inst.id}>
              {inst.name}
            </option>
          ))}
        </select>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
          style={{ color: 'var(--text-muted)' }}
          aria-hidden="true"
        >
          <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
