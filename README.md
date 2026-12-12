# Music Note Trainer

Offline-first Progressive Web App for practicing note recognition on treble and bass clefs.
Built for short, repeatable sessions: the app renders one note on a staff, you answer with a
note letter, and it tracks accuracy, response time, and streaks locally on your device.

No account, backend, network API, analytics, or tracking is used.

## Stack

| Concern | Choice | Why |
|---|---|---|
| App shell | React 19 + Vite 7 + TypeScript (strict) | Small, fast, static-host friendly |
| Notation | [VexFlow](https://vexflow.com/) 5 (`vexflow/bravura`) | Programmatic SVG notation, correct clef placement, ledger lines; Bravura font is bundled and loaded from a data URI, so it works offline |
| Persistence | IndexedDB (small hand-written wrapper) | Structured sessions/results without adding a dependency |
| PWA | `vite-plugin-pwa` (Workbox `generateSW`) | Precached shell + offline navigation fallback + update prompt |
| Tests | Vitest + Testing Library + fake-indexeddb | Unit tests for music/exercise logic and UI flow tests |
| Icons | Generated PNGs (`npm run icons`) | 192/512 any-purpose icons and a 512 maskable icon |

VexFlow is loaded on demand (dynamic import) so the initial app shell is ~83 kB gzipped;
the notation chunk (~486 kB gzipped, mostly the embedded Bravura font) is precached for offline use.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build and local preview:

```bash
npm run build
npm run preview    # http://localhost:4173
```

Other scripts:

```bash
npm test           # unit + integration tests
npm run typecheck  # tsc --noEmit
npm run icons      # regenerate PWA icons in public/icons
```

> Service workers are intentionally disabled in `npm run dev`. PWA installation and offline
> behavior must be verified against `npm run build && npm run preview` (HTTPS or localhost).

## How to use

1. Choose clef (Treble, Bass, or Both), a note range, question count (10/20/50/unlimited), and an
   answer mode (multiple choice or keyboard).
2. Start practice. Answer with the on-screen buttons, or press **A–G**.
3. Feedback is immediate; press **Enter** (or click Next) to continue.
4. Tap/click the staff card (the rendered note) to hear its pitch as a synthesized piano tone.
5. At the end, review accuracy, average response time, longest streak, and missed questions.
6. Progress and Settings hold local history, note-by-note accuracy, weak notes, theme, sound,
   language, and JSON export/import/reset.
7. Switch the interface between English and Tiếng Việt in Settings → Language; the choice is
   persisted locally.

Practice defaults start from the settings values, and the last started configuration is remembered
automatically.

## Project structure

```
src/
  domain/                 music + exercise logic (no React, no DOM)
    notes.ts              note identity, clef reference notes, staff positions, ranges
    exercise.ts           question generation, answer parsing, scoring, session completion
    progress.ts           aggregate stats, weak notes, daily summary, storage mapping
  storage/                IndexedDB persistence
    db.ts                 database/stores/transaction helpers
    repository.ts         settings, sessions/results, reset, export/import
    validation.ts         strict import validation + lenient local-data parsing
    types.ts, defaults.ts stored entity types and defaults
  i18n/                   language type, English/Vietnamese messages, React context
  ui/                     React components, pages, hooks, styles, Web Audio feedback/note synth
  pwa/UpdatePrompt.tsx    service-worker update / offline-ready prompt
  styles/global.css       responsive light/dark theme
tests/                    note mapping, exercise, progress, i18n, audio, storage, UI flow
scripts/generate-icons.mjs  dependency-free PNG icon generator
```

Music theory never lives inside UI components: components render a `Question` produced by the
domain layer, and the staff renderer only converts a note letter/octave into VexFlow input.

## Note mapping rules

`staffPosition` is the single source of truth: the number of diatonic steps above the bottom
staff line. `0` is the bottom line, `1` the first space, `-1` the space below the staff, `-2` the
first ledger line below, and so on.

- Treble bottom line = **E4**
- Bass bottom line = **G2**
- One line-to-space or space-to-line move = **1** staff position
- Supported range: positions **−4 … 12** (staff plus up to two ledger lines on either side)
- Default range: **0 … 8** (five lines and four spaces, no ledger lines)

The mapping is tested in both directions, and `tests/notes.test.ts` also compares every supported
position/clef pair with VexFlow's own line table, so renderer and domain cannot silently drift apart.

## Localization

All interface copy lives in `src/i18n/messages.ts` (English source of truth + Vietnamese
dictionary). Settings → Language switches instantly and is stored with the other settings as
`language: "en" | "vi"`; `<html lang>` and the document title follow the selection. Imported
export files from before this field existed are treated as English.

## Note playback

Tapping the staff card in practice plays the current note through Web Audio using an additive
piano-like synth (four partials, fast attack, exponential decay). It is fully offline, needs no
sample files, plays on a user gesture, and is independent of the optional answer-feedback beep.
`noteToMidi` / `noteFrequency` live in the music domain and are unit tested.

## Data storage

IndexedDB database `music-note-trainer` (version 1):

- `settings` — single record (`id: "settings"`)
- `sessions` — completed session summaries, newest-first listing
- `results` — per-question results with clef, note letter/octave, staff position, answer,
  correctness, response time, timestamp

Accuracy is stored as a fraction (0–1) and displayed as a percentage. Timestamps are ISO 8601.
Corrupt or partial local records are skipped/fall back to defaults instead of breaking the app.
A session is saved atomically with all its results. Import validates the full bundle first and asks
for confirmation before replacing data.

## PWA and offline testing

The production build emits `manifest.webmanifest`, `sw.js`, and precaches the app shell, the
notation chunk, fonts, and icons.

1. `npm run build && npm run preview`
2. Open `http://localhost:4173`, wait for the "Ready to work offline" message, then reload once.
3. In DevTools → Application:
   - Manifest: name, short name, start URL, display `standalone`, theme/background colors, and
     icons (192, 512, maskable 512) should be valid.
   - Service Workers: `sw.js` should be activated and controlling the page.
4. DevTools → Network → **Offline** (or stop the preview server), then reload. The app shell,
   practice flow, staff rendering, scoring, and saved history must keep working.
5. Rebuild and reload to see the update prompt; reloading must not clear practice data.

> Verified: the production build was reloaded with the preview server stopped, using a controlling
> service worker, and a complete answer/feedback/question cycle ran from the cache.

Installation:
- Chromium: use the install button in the address bar or Settings → Install app when offered.
- iOS/iPadOS: Safari → Share → Add to Home Screen. Settings shows this guidance when no install
  prompt is available.

## Deployment

The app is a static site. Deploy the `dist` folder to GitHub Pages, Cloudflare Pages, Netlify, or
any static host over HTTPS.

If the site lives under a sub-path, build with the matching base:

```bash
VITE_BASE=/note-sprint/ npm run build
```

`VITE_BASE` is used for Vite asset URLs, the manifest `start_url`/`scope`, and the service-worker
navigation fallback.

## Testing

```bash
npm test
```

Covered by automated tests:

- Treble/bass reference notes, both mapping directions, ledger positions, VexFlow agreement
- Range validation, both-clef generation, balanced distribution (shuffled-bag), no immediate repeats
- Answer parsing (only A–G), correctness, accuracy, average response time, streaks, completion
- Progress aggregation, per-note accuracy, weak-note sample thresholds, daily summary
- Import validation (shape, ranges, duplicates, orphan results, unsupported version)
- Settings/session persistence, reset, export/import replacement
- Note pitch mapping (MIDI/frequency) and piano oscillator scheduling
- Language catalogue completeness, interpolation, plural forms
- UI: configure and finish a 10-question session, note playback tap, keyboard input mode,
  duplicate-submit prevention, English ↔ Vietnamese switching and persistence, settings
  persistence after remount, reset requiring confirmation

Manual checks performed in a production build at desktop and narrow widths: setup, treble/bass
rendering, ledger lines, multiple choice and keyboard answering, feedback, summary, progress,
settings, light/dark themes, and offline reload.

## Behavior decisions (documented ambiguities)

- **Reload during a session:** the in-progress session is discarded; only completed sessions are
  saved. Quitting early also discards the current session after confirmation.
- **Unlimited sessions:** a "Finish" action completes and saves the session with the answered
  questions once at least one question has been answered.
- **Default range:** positions 0–8 (inside the five lines/four spaces), matching "no ledger lines
  by default". Custom selects and presets cover staff ±1/±2 ledger lines.
- **Weak notes:** require at least 5 attempts and accuracy below 85%; otherwise no weak-note
  recommendation is shown.
- **"Practice weak notes"** uses the exact clef + letter + octave combinations from history as
  question targets.
- **Accuracy:** stored as a fraction, rounded to four decimals; average response time rounded to
  whole milliseconds.
- **Interrupted non-cached navigation:** Workbox serves the cached `index.html` shell.

## Known limitations / deferred P1–P2

- No octave identification in the answer (MVP answers are letters only; octave is stored for
  analysis).
- No timed/speed-training mode or speed score.
- No progress trend charts (recent sessions and per-note tables are shown instead).
- No explicit low/middle/high region chips; the custom lowest/highest note selectors cover the same
  need.
- No accidentals, key signatures, rests, rhythms, multi-note sequences, ear training, or
  instrument transposition (V2/V3 scope).
- Session review lists missed questions but does not replay them as a new set.
- No JSON merge import; import replaces data after validation and confirmation.
- Import validation error details are currently shown in English technical language in both UI
  languages; the surrounding headings and actions are translated.
- Note playback uses a synthesized piano-like timbre, not a sampled concert piano.

See `IMPLEMENTATION_REPORT.md` for the requirement-by-requirement summary.
