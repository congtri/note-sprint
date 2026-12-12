# Implementation report

## Scope delivered

MVP P0 requirements are implemented. Most P1 items are implemented as well; deferred items are
listed at the end.

## Product / app shell

- APP-001…005: "Music Note Trainer" branding, tab navigation (Practice, Progress, Settings),
  dashboard-style practice setup with "Start practice", responsive layout, and empty states.
- APP-006: today's questions/accuracy/session count shown on the practice screen.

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
- FB-010 (P1): timed/speed score not implemented.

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

- `npm test`: 8 files, 75 tests passing (music mapping, generator balance, scoring, progress,
  validation, storage, UI flows).
- `npm run typecheck`: clean.
- `npm run build`: production build succeeds; PWA plugin precaches 14 entries.
- Manual production-build checks with browser tooling: setup, treble/bass rendering, ledger lines,
  multiple-choice and keyboard answering, feedback, summary, progress, settings, dark theme.
- Offline check: stopped the preview server with the service worker controlling the page, reloaded,
  and completed an answer/feedback cycle (notation chunk and fonts came from the precache).
- Lighthouse/device matrix not run automatically; layout was checked at desktop and narrow widths
  using CSS breakpoints (720 px, 460 px, 360 px) and a 320 px minimum content width.

## Deferred / not implemented

- Octave-identification answers (P1)
- Timed/speed training and speed score (P1)
- Progress trend charts (P1)
- Region chips (superseded by custom range), session replay set (review list implemented)
- Accidentals, key signatures, rhythm, multi-note notation (P2/future)
- Spaced repetition, instrument modes, ear training (future roadmap)

## Notable decisions

- Default note range 0–8 (inside staff) to honor "no ledger lines by default".
- In-progress sessions are intentionally not persisted; reload/quit discards them (documented in
  README). Completed sessions are saved atomically.
- Weak-note sampling threshold prevents labeling a note weak from one mistake.
- VexFlow's Bravura font is embedded and loaded from a data URI to keep notation offline-capable.
