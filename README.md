# Symphony — Let your movements sing

A simple, expressive, browser-based virtual music studio controlled by natural hand gestures via MediaPipe Hand Landmarker and powered by Tone.js.

## Features

- **Four effortless chord progressions** — Choose a mood and start playing complete chords immediately with zero music theory required:
  - **Happy** — `C – G – Am – F` (Happy / Pop)
  - **Emotional** — `Am – F – C – G` (Emotional)
  - **Energetic** — `G – D – Em – C` (Uplifting)
  - **Calm** — `C – Am – F – G` (Relaxed)
- **Instrument-specific chord voicings** — The same four chords work seamlessly across every melodic instrument, each with its own natural sound and articulation:
  - Acoustic Piano (Salamander Grand Piano samples with synthesis fallback)
  - Electric Piano (FM tine model with tremolo & chorus)
  - Acoustic Guitar & Electric Guitar (open/driven strummed chord voicings)
  - Violin (polyphonic bowed string ensemble with vibrato)
  - Flute (airy, gently staggered chord arpeggio)
  - Bass Guitar (deep root–fifth–color chord beds)
- **Seven common drum beats** — `Basic Pop`, `Rock`, `Hip-Hop`, `Lo-fi`, `Funk`, `Slow Ballad`, and `Electronic Dance`, each with its own rhythm and synced to the shared `Tone.Transport` clock.
- **Dual-hand gesture control** — Move across four positions to select chords, pinch to play, or sweep vertically to strum guitars. Play two instruments simultaneously and swap hands anytime.
- **Live vocal monitoring** — Sing alongside chords and drums using your microphone with real-time level meter and gain control (strictly live—zero recording or downloads).

## Local Development

```bash
npm install
npm run dev
```
