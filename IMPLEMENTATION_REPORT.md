# Implementation report

## Scope delivered

MVP P0 requirements are implemented. Most P1 items are implemented as well; deferred items are
listed at the end.

## Product / app shell

- APP-001…005: "Music Note Trainer" branding, tab navigation (Practice, Progress, Settings),
  dashboard-style practice setup with "Start practice", responsive layout, and empty states.
- APP-006: today's questions/accuracy/session count shown on the practice screen.

## Design system (iOS 26 Liquid Glass inspired)

- `DESIGN_RULES.md` defines the visual direction. The UI uses centralized color, glass, radius,
  shadow, motion and layout tokens in `src/styles/global.css`.
- Glass is selective: sticky header, mobile floating bottom navigation, session toolbar, Progress
  stat/weak-note panels, update banner and dialogs. The notation sheet, settings cards and long-form
  content remain opaque for stable reading.
- Navigation uses three consistent line icons plus visible labels, with a tinted glass active state.
- Binary settings use switches; exclusive options use segmented glass controls.
- Solid-color fallbacks are provided for browsers without `backdrop-filter` and for reduced
  transparency/motion preferences. Lighthouse accessibility is 1.0 in light and dark themes.

## Practice configuration

- CFG-001…006: treble/bass/both, 10/20/50/unlimited, multiple choice/keyboard, custom note range
  with presets and validation, start, and cancel/back actions.
- CFG-007: custom lowest/highest note selectors cover regional ranges; defaults are staff-only.
- CFG-008: "Practice weak notes" from Progress targets historical weak notes.
- CFG-009 (P2): not implemented.

## Exercises and answers

- EX-001…016: one note at a time, clef label, balanced generation via a shuffled bag, valid range
  enforcement, six full-note multiple-choice options, octave-aware keyboard input (`A4`, `C5`),
  single submission per question, correct/incorrect feedback with the answer revealed, Next,
  per-question time, progress display, large touch targets, missed-question review. Octave
  identification (EX-015, P1) is now part of every answer; stored results keep both the answered
  letter and octave.

## Notation

- NOT-001…008: programmatic VexFlow SVG rendering, five lines, correct clef glyphs, mathematically
  correct noteheads (domain mapping verified against VexFlow's line table in tests), stems, centered
  noteheads, responsive scaling via SVG viewBox, and no pre-rendered note images. VexFlow is loaded
  in a separate, precached chunk.
- NOT-009 (P1): ledger lines supported (staff ±1/±2 presets and custom positions −4…12).
- NOT-010 (P2): not implemented.

## Feedback and scoring

- FB-001…008: immediate textual + icon + color feedback, correct answer on misses, accuracy, average
  response time, longest streak, summary at completion, no double counting.
- FB-009 (P1): optional sound feedback keeps failing silently if audio is unavailable; off by default.
- FB-010 (P1): configurable per-question time limit (off/5/10/15/30 s). A countdown is shown while
  answering; running out of time scores the question wrong and reveals the correct note. A separate
  speed score is not implemented.

## Progress and history

- PRO-001…006: completed sessions and per-question data saved locally; totals, accuracy, average
  response, and recent session history shown.
- PRO-007: accuracy by exact note and clef.
- PRO-008/009: weak notes require ≥5 attempts and <85% accuracy; "Practice weak notes" builds a
  targeted session.
- PRO-010 (P1): trend charts not implemented.
- PRO-011 (P2): not implemented.

## Settings and data

- SET-001/002: settings persist; reset requires explicit confirmation and resets history + settings.
- SET-003/004: JSON export and validated, confirmed import (replace only).
- SET-005/006: reduced-motion preference plus OS media query; light/dark/system themes.
- Added language setting (English / Tiếng Việt), persisted with settings; full UI, aria labels,
  document language/title, and date formatting switch immediately.
- Added note sound choice (recorded piano samples / synth), persisted with settings. Samples are
  bundled offline and precached; synth is the fallback if a sample fails to load.

## PWA

- PWA-001…011: manifest with required fields, 192/512/maskable icons, registered service worker,
  precached shell/assets (including notation chunk and fonts), offline core flow and history,
  SPA offline fallback, update prompt, no network dependency for logic, HTTPS-ready static build.
- PWA-012/013: install prompt where supported, install guidance for iOS, standalone display.

## Note playback (beyond MVP scope, user-requested)

- Tapping/clicking the staff card plays the current note with either the bundled `piano-keys-long-reverb`
  samples (public-domain pack, note name in the last two filename characters) or the synth.
- Uses tested MIDI/frequency conversion, is keyboard-operable, and has a translated accessible
  label + hint. Samples are precached for offline use and fall back to synth if unavailable.

## Accessibility / NFR

- Semantic buttons/fieldsets/radios, visible focus, keyboard-operable controls, labelled answer
  buttons, live feedback region, correctness never conveyed by color alone, contrast-checked
  light/dark palettes, reduced-motion support, no horizontal overflow design, no backend/analytics.

## Verification

- `npm test`: 12 files, 140 tests passing (music mapping, accidentals, key signatures, instrument
  ranges, transposition, pitch detection, melody sequences, generator balance, scoring, timed and
  time-attack sessions, progress, review scheduling, validation, storage, active-session resume,
  UI flows).
- `npm run typecheck`: clean.
- `npm run build`: production build succeeds; PWA plugin precaches 14 entries.
- Manual production-build checks with browser tooling: setup, treble/bass rendering, ledger lines,
  multiple-choice and keyboard answering, feedback, summary, progress, settings, dark theme.
- Offline check: stopped the preview server with the service worker controlling the page, reloaded,
  and completed an answer/feedback cycle (notation chunk and fonts came from the precache).
- Lighthouse/device matrix not run automatically; layout was checked at desktop and narrow widths
  using CSS breakpoints (720 px, 460 px, 360 px) and a 320 px minimum content width.

## v1.2 feature additions

- **Practice modes:** fixed question sets or 30/60/120-second time attacks with a
  correct-per-minute summary score. The setup remembers both the mode and length.
- **Accidentals and key signatures:** naturals only, sharps, flats, or mixed, plus all 30 major and
  relative-minor key signatures. Notes render with VexFlow accidentals or a key signature, answers
  include the accidental (`C#4`, `Db4`), progress groups accidentals separately, and
  weak-note/review targets preserve them. Natural-note piano samples are used where available;
  accidentals use the synth so the pitch is correct.
- **Ear training:** a third answer mode hides the staff, plays the note on start/next, and reveals
  the notation after answering. A replay button is always available.
- **Resume sessions:** a single `activeSession` snapshot is written after each answer; after a
  reload the Practice screen offers Resume or Discard. Finishing or discarding clears it.
- **Progress additions:** 14-day accuracy/question trend chart, personal bests (with a minimum
  sample), practice-day streaks, daily question goal, and a derived spaced-review list of due
  notes with a one-tap review session.
- **Practice additions:** replay missed questions as a new targeted set, drill a single note from
  the per-note table, named saved presets, instrument written-range presets, auto-advance after a
  correct answer, and a printable 20-question worksheet with an answer key.
- **Display options:** letter names or Vietnamese solfège (Đô, Rê, Mi…), persisted with settings.
- **Minor keys:** key selection now covers 15 major and 15 relative-minor keys, grouped in the
  selector; the same accidental maps are used for the staff.
- **Pitch check:** a microphone tool that displays a note and verifies a steady played/sung pitch,
  with live detected note, cents meter and reference playback. It is not part of scored sessions.
- **Melody reading:** a three-note, single-clef reading drill with ordered text answers, playback
  and per-note feedback. Rhythm/timing is deliberately out of scope for now.
- **Playback transposition:** choose concert pitch, Bb (−2), Eb (−9), F (−7), A (−3) or tenor sax
  (−14). Notation and answers remain written pitch; playback, ear training and pitch matching use
  concert pitch.
- **PWA shortcuts:** Practice and Progress shortcuts in the manifest.

## Deferred / not implemented

- Modal key signatures (major and relative-minor keys are supported).
- Rhythm, rests, timing and longer multi-note sequences/melodies in scored practice; the melody
  tool covers three quarter notes only.
- Interval and chord recognition.
- Microphone pitch detection as a scored answer mode (the Pitch check tool is standalone).
- Custom/per-instrument transposition beyond the listed presets.
- Region chips (superseded by custom range).
- JSON merge import (replace-only remains).
- Progress filters by session/answer mode.

## Notable decisions

- Default note range 0–8 (inside staff) to honor "no ledger lines by default".
- In-progress sessions are intentionally not persisted; reload/quit discards them (documented in
  README). Completed sessions are saved atomically.
- Weak-note sampling threshold prevents labeling a note weak from one mistake.
- VexFlow's Bravura font is embedded and loaded from a data URI to keep notation offline-capable.
