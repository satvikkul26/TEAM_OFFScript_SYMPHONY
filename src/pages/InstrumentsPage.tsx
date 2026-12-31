import { ArrowRight } from 'lucide-react';
import { INSTRUMENT_LIBRARY } from '../services/instrumentManager';
import type { InstrumentId } from '../types/instruments';

interface InstrumentsPageProps {
  onLaunchWithInstrument: (id: InstrumentId, slot?: 'slot-1' | 'slot-2') => void;
}

export function InstrumentsPage({ onLaunchWithInstrument }: InstrumentsPageProps) {
  return (
    <main className="mx-auto max-w-[1440px] px-5 py-12 md:px-8 md:py-16">
      <div className="max-w-2xl border-b pb-8" style={{ borderColor: 'var(--border-subtle)' }}>
        <span className="micro-label">INSTRUMENT LIBRARY</span>
        <h1 className="font-display mt-2 text-[2.4rem] leading-tight sm:text-[2.8rem]">
          Eight voices, shaped for chords.
        </h1>
        <p className="mt-3 text-[0.95rem] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Every melodic instrument shares the same popular chord library while preserving its own authentic articulation—from grand piano strikes and guitar strums to bowed string swells and airy flute arpeggios.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
        {INSTRUMENT_LIBRARY.map((inst) => (
          <article key={inst.id} className="surface-panel flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="micro-label">{inst.category}</span>
                <span className="mono-num text-[0.6875rem]" style={{ color: 'var(--text-muted)' }}>
                  {inst.engineLabel}
                </span>
              </div>
              <h2 className="font-display mt-3 text-[1.75rem] leading-tight">{inst.name}</h2>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--active-olive)' }}>
                {inst.voicingStyle}
              </p>
              <p className="mt-2.5 text-[0.875rem] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {inst.description}
              </p>

              <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                <span className="micro-label !text-[10px]">GESTURE MAPPING</span>
                <ul className="mt-2.5 space-y-1.5">
                  {inst.gestureTips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2 text-[0.8125rem]" style={{ color: 'var(--text-secondary)' }}>
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full" style={{ backgroundColor: 'var(--taupe)' }} />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => onLaunchWithInstrument(inst.id, 'slot-1')}
                className="btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-[0.8125rem] font-medium"
              >
                Load in Instrument 01
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onLaunchWithInstrument(inst.id, 'slot-2')}
                className="btn-secondary px-3.5 py-1.5 text-[0.8125rem]"
              >
                Load in Instrument 02
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
