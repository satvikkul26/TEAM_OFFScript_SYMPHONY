# Symphony — Let your movements sing

A simple, expressive, browser-based virtual music studio controlled by natural hand gestures via MediaPipe Hand Landmarker and powered by Tone.js.

## Features

- **Four built-in moods** — Choose a mood and start playing complete chords immediately with zero music theory required:
  - **Happy** — `C – G – Am – F` (Happy / Pop)
  - **Emotional** — `Am – F – C – G` (Emotional)
  - **Energetic** — `G – D – Em – C` (Uplifting)
  - **Calm** — `C – Am – F – G` (Relaxed)
- **Custom moods** — Click **Create mood** to build, name, edit, reorder, or delete your own 4-chord mood from the 7 major and 7 minor chords (`C–B`). Custom moods are stored in `localStorage` and work identically with auto-play, Jam along, keyboard shortcuts, and hand gestures.
- **Independent mood per instrument** — Selecting a mood in the top bar keeps both instruments synced together by default; open **Settings** on either instrument panel to assign a different mood to Instrument 01 or Instrument 02.
- **Eight instruments with authentic chord voicings** — Every melodic instrument renders the active chords with its own sound and articulation:
  - Acoustic Piano (Salamander Grand Piano samples with synthesis fallback)
  - Electric Piano (FM tine model with tremolo & chorus)
  - Acoustic Guitar & Electric Guitar (open/driven strummed chord voicings)
  - Violin (polyphonic bowed string ensemble with vibrato)
  - Flute (airy, gently staggered chord arpeggio)
  - Bass Guitar (deep root–fifth–color chord beds)
  - Drums (7-piece acoustic kit for live accents alongside the beat loop)
- **Seven synchronized drum beats** — `Basic Pop`, `Rock`, `Hip-Hop`, `Lo-fi`, `Funk`, `Slow Ballad`, and `Electronic Dance`, scheduled directly on `Tone.Transport` timestamps with smooth bar-boundary switching.
- **Auto-play & Jam along modes** — Loop both instruments together in **Auto-play** (always starting on chord 1 at a bar boundary without restarting running drums), or toggle **Jam along** to keep the beat and follow **NOW / NEXT** chord cues and a live beat countdown while playing manually.
- **Dual-hand gesture control** — Each hand gets all four chords inside its own half of the mirrored camera feed, with live guide strips, a brief chord flash overlay (respecting `prefers-reduced-motion`), and a skippable first-time camera tutorial (replayable from the **Guide** modal).
- **Merged Studio & Gesture Guide** — Setup tips, keyboard shortcuts, live hand readiness checks, voicing/gesture reference table, and tutorial replay all live inside the in-studio **Guide** modal.
- **Responsive desktop, tablet & mobile layouts** — Centered camera stage flanked by both instrument panels on desktop, stacked camera with side-by-side panels on tablet, and a **01 / 02** tab switcher with horizontally scrollable mood and drum chips on mobile.
- **Live vocal monitoring** — Expand the collapsible **Mic** panel to sing alongside chords and drums with a real-time level meter, gain control, and mute toggle.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `1` – `4` | Play chords 1–4 on Instrument 01 |
| `Shift` + `1` – `4` | Play chords 1–4 on Instrument 02 |
| `Space` | Play / pause the drum beat |

Shortcuts are ignored while typing in inputs, while modals are open, and on key repeat.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Computer Vision:** `@mediapipe/tasks-vision` Hand Landmarker (local WASM assets in `public/mediapipe/wasm/`)
- **Audio:** `Tone.js` & Web Audio API (shared `Tone.Transport` clock)
- **Deployment:** Static build ready for Vercel (`vercel.json` included)

## Local Development

```bash
npm install
npm run dev
```

## Production Build & Preview

```bash
npm run build
npm run preview
```

## Privacy & Scope

All webcam tracking, gesture detection, audio playback, and microphone monitoring run locally in your browser. Symphony has no accounts, no backend, no recording, and no downloads. Only user-created custom moods and the one-time camera tutorial dismissal flag are stored in `localStorage`.
