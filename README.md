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

VexFlow is loaded on demand (dynamic import) so the initial app shell is ~101 kB gzipped;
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
npm run piano-samples  # regenerate src/ui/pianoSamples.ts from the audio pack
```

> Service workers are intentionally disabled in `npm run dev`. PWA installation and offline
> behavior must be verified against `npm run build && npm run preview` (HTTPS or localhost).

## How to use

1. Choose an instrument range preset (Piano, Violin, Cello, Flute, Guitar, Voice) or
   set the clef (Treble, Bass, or Both), key signature (30 major/relative-minor
   keys), note range, accidentals (naturals only, sharps, flats, or both),
   a session type (question set or 30/60/120-second time attack), and an optional
   per-question time limit (off/5/10/15/30 seconds). A non-C key signature supplies
   the accidentals, so the random accidental selector is hidden.
2. Start practice. Every scored drill uses multiple-choice buttons; press **Enter**
   (or click Next) after answering to continue. Running out of time counts the
   question as wrong.
3. Ear training hides the staff, plays the note, and reveals the notation after
   you answer. Tap the listened-note button to hear it again.
4. Tap/click the staff card (the rendered note) to hear its pitch as a piano
   sample or synthesized tone.
5. At the end, review accuracy, average response time, longest streak, and missed
   questions. Use **Practice missed notes** to replay only those targets.
6. Progress holds accuracy, a 14-day trend chart, personal bests, notes due for
   review, weak notes, recent sessions, and a per-note table. Select a note name
   to drill it on its own.
7. The setup screen shows today's goal, streak, saved presets, and a
   **Printable worksheet** generated from the current setup.
8. Progress and Settings hold local history, note-by-note accuracy, weak notes,
   theme, sound, language, note-name style (letters or solfège), daily goal,
   auto-advance, and JSON export/import/reset.
9. An interrupted session is saved after every answer; after a reload the
   Practice screen offers to resume or discard it.
10. Use **Pitch check (microphone)** on the setup screen to play or sing a
    displayed note and see whether the detected pitch matches.
11. Use **Melody reading** to read a three-note sequence from left to right, then tap
    the available note buttons in that order. Undo removes the last pick; the answer
    is checked note by note (pitch only; rhythm is not scored yet).
12. For transposing instruments, choose a playback transposition (Bb, Eb, F, A,
    tenor sax). The staff and answers stay written; playback and pitch check use
    concert pitch.
13. Switch the interface between English and Tiếng Việt in Settings → Language;
    the choice is persisted locally.

Practice defaults start from the settings values, and the last started configuration is remembered
automatically.

## Design

The interface follows the product design rules in [`DESIGN_RULES.md`](DESIGN_RULES.md): an iOS 26
Liquid Glass-inspired visual language with selective translucent navigation and toolbars, a stable
opaque notation sheet, semantic color tokens, light/dark themes, icon-based floating navigation,
switches for binary settings, and subtle state feedback. Visual tokens and glass materials live at
the top of `src/styles/global.css`.

## Project structure

```
src/
  domain/                 music + exercise logic (no React, no DOM)
    notes.ts              note identity, accidentals, clef reference notes, staff positions, ranges
    exercise.ts           question generation, answer parsing, scoring, session completion, worksheets
    progress.ts           aggregate stats, trends, streaks, personal bests, review schedule, weak notes
  storage/                IndexedDB persistence
    db.ts                 database/stores/transaction helpers (v2 adds activeSession)
    repository.ts         settings, sessions/results, active session, reset, export/import
    validation.ts         strict import validation + lenient local-data parsing
    types.ts, defaults.ts stored entity types and defaults
  i18n/                   language type, English/Vietnamese messages, React context
  ui/                     React components, pages, hooks, styles, Web Audio feedback/note synth
    components/Worksheet.tsx  printable worksheet overlay
    components/PitchCheck.tsx microphone pitch tool
    components/MelodyReading.tsx three-note reading tool
    components/SequenceStaff.tsx multi-note VexFlow staff
    components/TrendChart.tsx dependency-free SVG trend chart
    noteLabels.ts         letter/solfège display names, including accidentals and keys
    pitchDetection.ts     autocorrelation pitch detection + frequency/label mapping
    hooks/usePitchDetection.ts  microphone stream + analyser lifecycle
  pwa/UpdatePrompt.tsx    service-worker update / offline-ready prompt
  styles/global.css       responsive light/dark theme, print styles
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
dictionary). Vietnamese is the default language for new installs; Settings → Language switches
instantly and is stored with the other settings as `language: "en" | "vi"`; `<html lang>` and the
document title follow the selection. Imported export files from before this field existed are
treated as Vietnamese.

## Note playback

Tapping the staff card in practice plays the current note through Web Audio using an additive
piano-like synth (four partials, fast attack, exponential decay). It is fully offline, needs no
sample files, plays on a user gesture, and is independent of the optional answer-feedback beep.
`noteToMidi` / `noteFrequency` live in the music domain and are unit tested.

## Data storage

IndexedDB database `music-note-trainer` (version 2):

- `settings` — single record (`id: "settings"`)
- `sessions` — completed session summaries, newest-first listing
- `results` — per-question results with clef, note letter/octave/accidental, staff position,
  answer, correctness, response time, timestamp
- `activeSession` — one in-progress snapshot (question, results, config); cleared on finish,
  discard, import, or reset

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

### Cloudflare Pages (recommended)

Cloudflare Pages can build and deploy automatically on every push through its Git integration:

1. In the Cloudflare dashboard, open **Workers & Pages → Create → Pages → Connect to Git** and
   select this repository.
2. Use production branch `main`, build command `npm run build`, and output directory `dist`.
3. Leave the framework preset as Vite (or None). Node.js is pinned by `.nvmrc`; no dashboard
   environment variable is required.
4. Save and deploy. Pushes to `main` publish production, and other branches/PRs get preview URLs.

Use `npm test && npm run build` as the build command if tests should gate deployments. The
`public/_headers` file is copied into `dist` and prevents browsers from caching `sw.js` and the
manifest across releases.

### Cloudflare Workers static assets (optional)

The repository also includes `wrangler.jsonc` for the Workers static-assets path. In Workers
Builds (or locally), build with `npm run build` and deploy with:

```bash
npx wrangler deploy
```

The configuration serves `dist` and falls back to `index.html` for client-side navigation.

### Base path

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

- Treble/bass reference notes, both mapping directions, ledger positions, accidentals, VexFlow agreement
- Range validation, both-clef generation, balanced distribution (shuffled-bag), no immediate repeats
- Accidental modes, key signatures (major + relative minor), accidental display/parsing, and accidental-aware choices
- Instrument range profile matching and written-to-concert transposition
- Pitch detection (sine/harmonic tones, silence rejection) and frequency-to-note/cents mapping
- Three-note melody generation, ordered note-picker answers, and picker-pool coverage
- Answer parsing (A–G with optional sharps/flats), correctness, accuracy, average response time, streaks, completion
- Progress aggregation, per-note accuracy, weak-note sample thresholds, daily summary, trend, streaks,
  personal bests, review scheduling
- Import validation (shape, ranges, duplicates, orphan results, unsupported version, accidentals)
- Settings/session persistence, active-session save/resume, reset, export/import replacement
- Note pitch mapping (MIDI/frequency) and piano oscillator scheduling
- Language catalogue completeness, interpolation, plural forms
- UI: configure and finish a 10-question session, note playback tap, multiple-choice only,
  duplicate-submit prevention, English ↔ Vietnamese switching and persistence, solfège labels,
  saved presets, printable worksheet, ear training, time attack, resume, reset confirmation

Manual checks performed in a production build at desktop and narrow widths: setup, treble/bass
rendering, ledger lines, multiple choice answering, feedback, summary, progress,
settings, light/dark themes, and offline reload.

## Behavior decisions (documented ambiguities)

- **Reload during a session:** the in-progress session is saved after each answer and offered for
  resume on the Practice screen. Discarding or finishing clears the snapshot; only completed
  sessions are stored in history.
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

- Key signatures cover major and relative-minor keys; modal keys are not offered.
- Instrument profiles are written-range presets; playback transposition supports common
  Bb/Eb/F/A instruments but there is no custom or per-instrument transposition editor.
- Microphone input is a standalone pitch-check tool, not a scored answer mode.
- Melody reading covers three-note pitch sequences; rhythm, rests, timing and longer melodies are
  not implemented.
- No interval/chord recognition.
- Ear training covers single-note identification, not a full curriculum.
- No microphone pitch detection.
- No progress filters by session mode (ear training vs reading).
- No explicit low/middle/high region chips; the custom lowest/highest note selectors cover the same
  need.
- No JSON merge import; import replaces data after validation and confirmation.
- Import validation error details are currently shown in English technical language in both UI
  languages; the surrounding headings and actions are translated.
- Note playback uses recorded piano samples for natural notes and a synthesized piano-like timbre
  for accidentals (the sample pack has no accidentals).

See `IMPLEMENTATION_REPORT.md` for the requirement-by-requirement summary.

## License

Released under the [MIT License](LICENSE).
