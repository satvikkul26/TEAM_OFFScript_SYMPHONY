import { ArrowRight, Mic, Layers, Hand } from 'lucide-react';
import type { AppView } from '../types/studio';
import type { InstrumentId } from '../types/instruments';
import { INSTRUMENT_LIBRARY } from '../services/instrumentManager';

interface HomeProps {
  onNavigate: (view: AppView) => void;
  onLaunchWithInstrument: (id: InstrumentId) => void;
}

const SHOWCASE_IDS: InstrumentId[] = [
  'acoustic-piano',
  'acoustic-guitar',
  'drums',
  'violin',
  'flute',
  'bass',
];

export function Home({ onNavigate, onLaunchWithInstrument }: HomeProps) {
  const showcaseInstruments = INSTRUMENT_LIBRARY.filter((i) => SHOWCASE_IDS.includes(i.id));

  return (
    <main className="mx-auto max-w-[1440px] px-5 md:px-8">
      {/* Hero Section */}
      <section className="grid grid-cols-1 items-center gap-10 py-14 md:py-20 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col items-start lg:col-span-5">
          <span className="micro-label mb-5">SYMPHONY · VIRTUAL MUSIC STUDIO</span>
          <h1 className="font-display text-[2.75rem] leading-[1.06] sm:text-[3.4rem] lg:text-[3.8rem]">
            Make music with your hands.
          </h1>
          <p
            className="mt-5 max-w-[42ch] text-[1rem] leading-[1.65]"
            style={{ color: 'var(--text-secondary)' }}
          >
            An expressive little music studio. Play full chords, pair popular drum beats, and sing along using nothing but your gestures.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="btn-primary flex items-center gap-2 px-5 py-2.5 text-[0.875rem] font-medium"
            >
              <span>Enter the studio</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('how-it-works-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="btn-secondary px-5 py-2.5 text-[0.875rem] font-medium"
            >
              How it works
            </button>
          </div>

          <p className="mt-7 font-mono text-[0.6875rem] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Let your movements sing · 4 chord progressions · 7 drum beats
          </p>
        </div>

        <div className="lg:col-span-7">
          <figure
            className="overflow-hidden border"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
          >
            <img
              src="/images/hero-studio.webp"
              alt="Hands gracefully poised above a pale oak desk in a sunlit minimalist studio, shaping music with natural gestures"
              className="block aspect-[3/2] w-full object-cover"
            />
            <figcaption
              className="flex items-center justify-between border-t px-4 py-2.5"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--surface)' }}
            >
              <span className="micro-label !text-[10px]">DUAL-HAND CHORD WORKSTATION</span>
              <span className="mono-num text-[0.6875rem]" style={{ color: 'var(--text-muted)' }}>
                4 moods · 7 drum beats
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works-section"
        className="border-t py-16 md:py-20"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="micro-label">PROCESS</span>
            <h2 className="font-display mt-2 text-[2rem] leading-tight sm:text-[2.3rem]">
              Three quiet steps to play.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="self-start text-[0.875rem] underline underline-offset-4 transition-opacity hover:opacity-75 sm:self-auto"
            style={{ color: 'var(--text-secondary)' }}
          >
            Open gesture guide in Studio
          </button>
        </div>

        <div className="grid grid-cols-1 gap-px border md:grid-cols-3" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--border)' }}>
          {[
            {
              step: '01',
              title: 'Choose a mood & instrument',
              body: 'Pick Happy, Emotional, Energetic, or Calm and pair any two instruments with one of 7 popular drum beats.',
            },
            {
              step: '02',
              title: 'Move your hands',
              body: 'Move across four simple positions to switch chords—every gesture triggers a complete, rich chord.',
            },
            {
              step: '03',
              title: 'Create music',
              body: 'Add a second instrument, play a steady drum beat underneath, and sing along live through your microphone.',
            },
          ].map((item) => (
            <div key={item.step} className="flex flex-col justify-between p-7" style={{ backgroundColor: 'var(--surface)' }}>
              <span className="mono-num text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
                {item.step}
              </span>
              <div className="mt-8">
                <h3 className="font-display text-[1.4rem] leading-snug">{item.title}</h3>
                <p className="mt-2.5 text-[0.875rem] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {item.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Instrument Showcase */}
      <section className="border-t py-16 md:py-20" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="micro-label">INSTRUMENT LIBRARY</span>
            <h2 className="font-display mt-2 text-[2rem] leading-tight sm:text-[2.3rem]">
              Voices built for rich chords.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('instruments')}
            className="self-start text-[0.875rem] underline underline-offset-4 transition-opacity hover:opacity-75 sm:self-auto"
            style={{ color: 'var(--text-secondary)' }}
          >
            View all 8 instruments
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {showcaseInstruments.map((inst) => (
            <button
              key={inst.id}
              type="button"
              onClick={() => onLaunchWithInstrument(inst.id)}
              className="surface-panel group flex flex-col justify-between p-6 text-left transition-colors hover:border-[var(--text-muted)]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="micro-label !text-[10px]">{inst.category}</span>
                  <span className="mono-num text-[0.6875rem]" style={{ color: 'var(--text-muted)' }}>
                    {inst.voicingStyle.split(' ').slice(0, 2).join(' ')}
                  </span>
                </div>
                <h3 className="font-display mt-3 text-[1.5rem] leading-tight">{inst.name}</h3>
                <p className="mt-2 text-[0.8125rem] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {inst.description}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t pt-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {inst.engineLabel}
                </span>
                <span className="flex items-center gap-1 text-[0.75rem] font-medium transition-transform group-hover:translate-x-0.5">
                  Play <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Dual Instrument & Live Singing Feature Split */}
      <section className="border-t py-16 md:py-20" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="surface-panel flex flex-col justify-between p-8">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} strokeWidth={1.5} />
                <span className="micro-label">DUAL CHORD ENGINE</span>
              </div>
              <h2 className="font-display mt-4 text-[1.9rem] leading-tight">
                Two hands. Complete harmony.
              </h2>
              <p className="mt-3 text-[0.9rem] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Play acoustic guitar strums in one hand and sampled grand piano chords in the other while a synchronized drum beat anchors the room.
              </p>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3 border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <span className="micro-label !text-[10px]">LEFT HAND</span>
                <p className="mt-1 text-[0.875rem] font-medium">Acoustic Piano Chords</p>
              </div>
              <div>
                <span className="micro-label !text-[10px]">RIGHT HAND</span>
                <p className="mt-1 text-[0.875rem] font-medium">Acoustic Guitar Strums</p>
              </div>
            </div>
          </div>

          <div className="surface-panel flex flex-col justify-between p-8">
            <div>
              <div className="flex items-center gap-2">
                <Mic className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} strokeWidth={1.5} />
                <span className="micro-label">LIVE VOCAL INPUT</span>
              </div>
              <h2 className="font-display mt-4 text-[1.9rem] leading-tight">
                Sing along as you play.
              </h2>
              <p className="mt-3 text-[0.9rem] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Enable your microphone to blend live vocals directly with your chords and drum groove. Zero recording, zero uploads—built strictly for playing in the moment.
              </p>
            </div>
            <div className="mt-8 flex items-center justify-between border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2">
                <Hand className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} strokeWidth={1.5} />
                <span className="text-[0.8125rem]" style={{ color: 'var(--text-secondary)' }}>
                  Shared Tone.Transport tempo clock
                </span>
              </div>
              <span className="micro-label !text-[10px]">ZERO RECORDING</span>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t py-16 text-center md:py-24" style={{ borderColor: 'var(--border-subtle)' }}>
        <span className="micro-label">BEGIN</span>
        <h2 className="font-display mx-auto mt-3 max-w-xl text-[2.2rem] leading-tight sm:text-[2.7rem]">
          Open the room and let your movements sing.
        </h2>
        <p className="mx-auto mt-3 max-w-md text-[0.9rem]" style={{ color: 'var(--text-secondary)' }}>
          No music theory required. Every chord and rhythm stays harmonious and locked to the beat.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="btn-primary mt-8 inline-flex items-center gap-2 px-6 py-3 text-[0.9rem] font-medium"
        >
          <span>Enter the studio</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </section>

      <footer
        className="flex flex-col items-center justify-between gap-3 border-t py-8 text-[0.75rem] sm:flex-row"
        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
      >
        <span className="font-display text-[1rem]" style={{ color: 'var(--text)' }}>
          Symphony
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wider">
          Chord-based gesture studio · Local processing only
        </span>
      </footer>
    </main>
  );
}
