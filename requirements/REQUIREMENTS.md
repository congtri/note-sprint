# Music Note Trainer — Software Requirements Specification

**Document type:** Product and implementation requirements  
**Version:** 1.0  
**Status:** Initial implementation specification  
**Primary audience:** OpenCode / AI coding agent  
**Product type:** Offline-first Progressive Web App (PWA)

---

## 1. Product Overview

### 1.1 Product purpose

Build a web application that trains users to recognize written musical notes quickly and accurately when reading standard sheet music.

The primary learning outcome is **instant note recognition**: users should identify a note from its visual position on a staff without counting staff lines or spaces one by one.

The application is a personal practice tool. It should be lightweight, responsive, installable as a PWA, and usable without an account or network connection after the initial load.

### 1.2 Target users

- Beginner and intermediate music learners.
- People learning to read sheet music for an instrument.
- Users who want to improve note-reading accuracy and reaction speed.

### 1.3 Product principles

1. Focus on note-reading fluency, not broad music theory.
2. Make each practice session quick to start and easy to understand.
3. Give immediate, useful feedback.
4. Adapt practice to the user's weak notes over time.
5. Keep personal data on the device.
6. Work offline after installation/first successful load.
7. Keep the implementation simple enough to maintain and extend.

### 1.4 Out of scope for MVP

Do not implement these unless explicitly requested in a later phase:

- User accounts, authentication, cloud synchronization, or a backend.
- Multiplayer, social features, leaderboards, or public profiles.
- Full sheet-music import, OCR, camera scanning, or PDF recognition.
- Microphone-based pitch detection.
- Full ear-training curriculum.
- Interval recognition and chord recognition.
- Full piano simulator.
- Instrument-specific transposition workflows.
- Subscription, payment, advertising, or analytics services.

---

## 2. MVP Scope

The MVP must include:

1. PWA installation and offline support.
2. Practice setup.
3. Single-note recognition exercises.
4. Treble clef and bass clef.
5. Notes on staff lines and spaces, with configurable range.
6. Multiple-choice and keyboard-input answer modes.
7. Immediate correct/incorrect feedback.
8. Session summary.
9. Local practice history and basic progress statistics.
10. A responsive interface for mobile and desktop.
11. Settings persisted locally.

The architecture should allow later addition of speed training, ledger lines, accidentals, spaced repetition, note sequences, and instrument modes without rewriting the MVP.

---

## 3. Functional Requirements

Priority definitions:

- **P0:** Required for MVP acceptance.
- **P1:** Important; implement if it does not jeopardize P0 delivery.
- **P2:** Future enhancement; do not implement in MVP.

### 3.1 Application shell and navigation

| ID | Priority | Requirement |
|---|---|---|
| APP-001 | P0 | Provide a clear application name: “Music Note Trainer”. |
| APP-002 | P0 | Provide navigation to Practice, Progress, and Settings. |
| APP-003 | P0 | Display a concise home/dashboard view with a primary “Start Practice” action. |
| APP-004 | P0 | Preserve a consistent layout and navigation across mobile and desktop. |
| APP-005 | P0 | Show useful empty states when no practice history exists. |
| APP-006 | P1 | Show a lightweight daily practice summary on the home screen. |

### 3.2 Practice configuration

Before a session, users must be able to configure the exercise.

| ID | Priority | Requirement |
|---|---|---|
| CFG-001 | P0 | Select Treble Clef, Bass Clef, or Both. |
| CFG-002 | P0 | Select a question count: 10, 20, 50, or unlimited. |
| CFG-003 | P0 | Select an answer mode: Multiple Choice or Keyboard Input. |
| CFG-004 | P0 | Select a note range from supported note positions. Provide sensible defaults. |
| CFG-005 | P0 | Start a session using the selected configuration. |
| CFG-006 | P0 | Provide a way to return to setup or cancel before starting. |
| CFG-007 | P1 | Allow users to practice only selected note regions (low, middle, high). |
| CFG-008 | P1 | Allow a session to use random notes or a targeted weak-note set. |
| CFG-009 | P2 | Add configurable accidentals and key signatures. |

Defaults for first-time users:

- Clef: Treble.
- Note range: notes within the five staff lines and four spaces immediately adjacent to the staff; do not include ledger-line notes by default.
- Question count: 20.
- Answer mode: Multiple Choice.
- Untimed practice.

### 3.3 Note recognition exercise

| ID | Priority | Requirement |
|---|---|---|
| EX-001 | P0 | Display exactly one musical note at a time on a correctly rendered staff. |
| EX-002 | P0 | Display the selected clef clearly. |
| EX-003 | P0 | Generate note positions randomly within the configured range. |
| EX-004 | P0 | Ensure generated notes are valid for the selected clef and range. |
| EX-005 | P0 | Avoid accidental bias toward a small subset of notes; distribution should be reasonably balanced. |
| EX-006 | P0 | Display answer choices A, B, C, D, E, F, and G in Multiple Choice mode. |
| EX-007 | P0 | Accept A–G keyboard keys in Keyboard Input mode. |
| EX-008 | P0 | Ignore unrelated keyboard keys and prevent shortcuts from accidentally submitting answers. |
| EX-009 | P0 | Prevent multiple submissions for the same question. |
| EX-010 | P0 | After an answer, show whether it was correct and reveal the correct note if the answer was wrong. |
| EX-011 | P0 | Provide a “Next” action after feedback. |
| EX-012 | P0 | Track response correctness and response time for every question. |
| EX-013 | P0 | Show session progress, such as question number and progress bar. |
| EX-014 | P0 | Support touch interaction with adequately sized answer controls. |
| EX-015 | P1 | Allow optional octave identification (for example, C4 versus C5). |
| EX-016 | P1 | Allow users to replay or review missed questions at the end of a session. |

**Important answer rule:** In the MVP, the answer is the note letter (A–G), not the octave. If octave identification is enabled later, the question and answer model must include octave explicitly.

### 3.4 Music notation rendering

| ID | Priority | Requirement |
|---|---|---|
| NOT-001 | P0 | Render notation programmatically using SVG or a suitable notation library. |
| NOT-002 | P0 | Render five staff lines with consistent spacing and correct clef symbols. |
| NOT-003 | P0 | Render noteheads at mathematically correct staff positions for the selected clef. |
| NOT-004 | P0 | Render stems where appropriate, while keeping the visual exercise uncluttered. |
| NOT-005 | P0 | Keep noteheads visually centered on staff lines or spaces. |
| NOT-006 | P0 | Scale notation cleanly on narrow mobile screens and large desktop screens. |
| NOT-007 | P0 | Ensure notation remains sharp at different device pixel ratios. |
| NOT-008 | P0 | Do not use pre-rendered note images or manually positioned image assets for generated questions. |
| NOT-009 | P1 | Support ledger lines and notes outside the staff. |
| NOT-010 | P2 | Support accidentals, key signatures, rests, rhythm, and multi-note notation. |

Use a well-maintained notation library such as **VexFlow** if it fits the selected framework and current package ecosystem. The implementation agent may choose an equivalent library, but must document the choice and verify that it supports the required clefs and note positioning.

### 3.5 Feedback and scoring

| ID | Priority | Requirement |
|---|---|---|
| FB-001 | P0 | Provide immediate visual feedback after each answer. |
| FB-002 | P0 | Distinguish correct and incorrect answers using both text/icon and color; do not rely on color alone. |
| FB-003 | P0 | Show the correct note letter after an incorrect answer. |
| FB-004 | P0 | Calculate session accuracy as correct answers divided by answered questions. |
| FB-005 | P0 | Calculate average response time. |
| FB-006 | P0 | Track the longest consecutive correct-answer streak. |
| FB-007 | P0 | Show a session summary when the configured question count is completed. |
| FB-008 | P0 | Do not count a question more than once. |
| FB-009 | P1 | Add optional sound feedback, disabled by default. |
| FB-010 | P1 | Add a configurable timer and speed score. |

### 3.6 Progress and history

| ID | Priority | Requirement |
|---|---|---|
| PRO-001 | P0 | Save completed practice sessions locally. |
| PRO-002 | P0 | Save per-question data: clef, note identity, answer, correctness, and response time. |
| PRO-003 | P0 | Show total completed sessions and total questions answered. |
| PRO-004 | P0 | Show overall accuracy. |
| PRO-005 | P0 | Show average response time. |
| PRO-006 | P0 | Show recent session history with date, question count, and accuracy. |
| PRO-007 | P1 | Show accuracy grouped by note letter and clef. |
| PRO-008 | P1 | Identify weak notes based on a minimum sample count, not a single mistake. |
| PRO-009 | P1 | Provide a “Practice weak notes” action. |
| PRO-010 | P1 | Show progress trends over time. |
| PRO-011 | P2 | Add a spaced-repetition scheduler with per-note mastery states. |

For MVP, keep progress calculations transparent and deterministic. Do not label a note “mastered” based on a very small sample.

### 3.7 Settings and data management

| ID | Priority | Requirement |
|---|---|---|
| SET-001 | P0 | Persist user settings locally across reloads. |
| SET-002 | P0 | Provide a reset-data action with explicit confirmation. |
| SET-003 | P1 | Provide JSON export of settings and practice history. |
| SET-004 | P1 | Provide JSON import with validation and confirmation before replacing or merging data. |
| SET-005 | P1 | Provide a reduced-motion preference or respect the operating-system preference. |
| SET-006 | P1 | Allow the user to select light, dark, or system theme. |

---

## 4. PWA and Offline Requirements

PWA support is a core requirement, not a later enhancement.

| ID | Priority | Requirement |
|---|---|---|
| PWA-001 | P0 | Provide a valid web app manifest. |
| PWA-002 | P0 | Provide app name, short name, start URL, display mode, theme color, and background color in the manifest. |
| PWA-003 | P0 | Provide suitable app icons, including required maskable icon support where appropriate. |
| PWA-004 | P0 | Register a service worker. |
| PWA-005 | P0 | Cache the application shell and required static assets. |
| PWA-006 | P0 | Allow the app to open and perform core practice flows offline after the first successful load. |
| PWA-007 | P0 | Ensure practice history and settings remain available offline. |
| PWA-008 | P0 | Provide a useful offline fallback if a non-cached route is opened. |
| PWA-009 | P0 | Handle service-worker updates safely and inform the user when a new version is ready. |
| PWA-010 | P0 | Do not require network access for note generation, rendering, scoring, or progress tracking. |
| PWA-011 | P0 | Use HTTPS in deployed environments. |
| PWA-012 | P1 | Provide an install prompt or install guidance where supported. |
| PWA-013 | P1 | Ensure standalone display works without browser navigation chrome. |

**PWA implementation notes:**

- Use a service-worker strategy appropriate for a static/offline-first application.
- Pre-cache versioned application assets.
- Avoid caching user-generated or sensitive data in the service worker; store application data in IndexedDB.
- Make cache invalidation and application updates predictable.
- Test offline behavior using browser developer tools and at least one real mobile device if available.
- On iOS, do not assume the same install prompt behavior as Chromium browsers. Provide concise “Add to Home Screen” guidance when needed.

---

## 5. Data Model and Persistence

### 5.1 Storage strategy

Use IndexedDB for structured practice history and settings. A small wrapper library may be used if it reduces complexity. Do not introduce a backend.

LocalStorage may be used only for trivial preferences that do not need structured querying. Prefer one consistent storage approach unless there is a clear reason to split.

### 5.2 Suggested entities

#### AppSettings

- `id`
- `theme`
- `defaultClef`
- `defaultNoteRange`
- `defaultQuestionCount`
- `defaultAnswerMode`
- `soundEnabled`
- `updatedAt`

#### PracticeSession

- `id`
- `startedAt`
- `completedAt`
- `clefMode`
- `noteRange`
- `questionCount`
- `answerMode`
- `correctCount`
- `accuracy`
- `averageResponseTimeMs`
- `longestStreak`
- `status`

#### PracticeQuestionResult

- `id`
- `sessionId`
- `sequenceNumber`
- `clef`
- `noteLetter`
- `octave` (nullable in MVP if octave is not tested)
- `staffPosition`
- `userAnswer`
- `isCorrect`
- `responseTimeMs`
- `answeredAt`

### 5.3 Data integrity

- Generate stable unique IDs for stored records.
- Validate imported data before writing it.
- Handle missing or malformed local data gracefully.
- Do not lose completed sessions when settings are changed.
- Resetting data must require explicit confirmation.
- Store timestamps in ISO 8601 format or epoch milliseconds consistently.

---

## 6. Music Theory and Note Mapping Rules

Correct note mapping is a critical correctness requirement.

### 6.1 Note naming

Use the standard seven natural note letters:

`C, D, E, F, G, A, B`

The sequence repeats across octaves. The MVP tests note letters only, while the internal model should preserve enough information to identify the exact staff position and octave.

### 6.2 Staff-position mapping

Implement note placement using a single, tested mapping function rather than scattered UI calculations.

The mapping function must consider:

- Clef.
- Diatonic staff step.
- Octave.
- Staff-line spacing.
- Reference note for each clef.

Reference notes:

- Treble clef: the bottom staff line is E4.
- Bass clef: the bottom staff line is G2.

Each move from a line to the adjacent space, or from a space to the adjacent line, represents one diatonic step.

### 6.3 Clef correctness tests

Create unit tests that verify known reference positions and adjacent steps for both clefs.

At minimum, test:

- Treble clef bottom line = E4.
- Treble clef bottom space = F4.
- Treble clef next line = G4.
- Bass clef bottom line = G2.
- Bass clef bottom space = A2.
- Bass clef next line = B2.

Also test the mapping in both directions:

1. Musical note identity to staff position.
2. Staff position to musical note identity.

The tests must cover notes above and below the five-line staff if those positions are supported by the internal model.

---

## 7. UX and Visual Design Requirements

### 7.1 Design direction

- Clean, focused, modern learning tool.
- Avoid excessive decoration, gradients, and unnecessary animation.
- Prioritize the notation and answer controls.
- Use clear typography and consistent spacing.
- Keep the interface calm and suitable for repeated short practice sessions.
- Provide both light and dark themes if practical; at minimum, maintain readable contrast.

### 7.2 Practice screen layout

The practice screen should contain:

1. Session progress and question count.
2. Clef label.
3. Large, centered staff notation.
4. Answer controls.
5. Feedback area after submission.
6. Next-question action.

On mobile, the staff and answer controls must fit without horizontal scrolling at common viewport widths.

### 7.3 Accessibility

| ID | Priority | Requirement |
|---|---|---|
| UX-001 | P0 | All interactive controls must be keyboard accessible. |
| UX-002 | P0 | Provide visible focus indicators. |
| UX-003 | P0 | Use semantic buttons and form controls. |
| UX-004 | P0 | Provide accessible labels for answer choices and navigation. |
| UX-005 | P0 | Do not communicate correctness using color alone. |
| UX-006 | P0 | Maintain sufficient text and control contrast. |
| UX-007 | P0 | Respect reduced-motion preferences. |
| UX-008 | P1 | Announce answer feedback to assistive technologies using an appropriate live region. |

---

## 8. Technical Architecture Requirements

### 8.1 Architecture principles

Separate the application into clear layers:

1. **UI layer:** pages, components, layout, and interaction states.
2. **Exercise domain:** question generation, answer validation, session lifecycle, and scoring.
3. **Music domain:** note identity, clef mapping, staff-position calculation, and notation data.
4. **Rendering layer:** convert notation data into SVG or library-rendered notation.
5. **Persistence layer:** IndexedDB access, settings, session history, and import/export.
6. **PWA layer:** manifest, service worker, caching, and update handling.

Avoid putting music theory calculations directly inside UI components.

### 8.2 Suggested domain interfaces

The exact implementation may differ, but responsibilities should remain separated.

- `Note`: note letter, octave, and diatonic pitch position.
- `Clef`: treble or bass.
- `StaffPosition`: integer diatonic step relative to a documented reference.
- `ExerciseConfig`: clef selection, note range, question count, and answer mode.
- `Question`: note identity, clef, and staff position.
- `QuestionResult`: selected answer, correctness, and response time.
- `PracticeSession`: configuration, question results, and summary metrics.

### 8.3 Technology selection

The implementation agent should inspect the existing repository before choosing or replacing the stack.

If starting from an empty repository, use a lightweight, maintainable stack. A reasonable default is:

- TypeScript.
- React with Vite, or another lightweight framework already preferred by the repository.
- VexFlow or an equivalent notation renderer.
- IndexedDB for local persistence.
- A maintained PWA plugin or a small, well-structured service-worker implementation.
- Vitest or an equivalent test runner.

Do not add dependencies without a clear need. Pin compatible dependency versions and provide reproducible setup instructions.

### 8.4 Code quality

- Use strict TypeScript where TypeScript is selected.
- Keep functions small and responsibilities explicit.
- Avoid duplicated note-mapping logic.
- Keep business logic independent of browser UI where possible.
- Handle errors at storage and import/export boundaries.
- Do not use remote APIs for core functionality.
- Do not add analytics, telemetry, or third-party tracking.
- Include comments for non-obvious music-theory mapping rules.

---

## 9. Performance and Compatibility

| ID | Priority | Requirement |
|---|---|---|
| NFR-001 | P0 | Core practice interactions should feel immediate, without unnecessary loading states. |
| NFR-002 | P0 | The app should remain responsive during repeated question generation and rendering. |
| NFR-003 | P0 | Support current versions of major Chromium browsers, Safari, and Firefox to the extent supported by the selected stack. |
| NFR-004 | P0 | Support common mobile viewport sizes in portrait orientation. |
| NFR-005 | P0 | Avoid horizontal overflow on the main application screens. |
| NFR-006 | P0 | Core functionality must not depend on a network request after initial assets are cached. |
| NFR-007 | P1 | Keep the initial application bundle reasonably small and lazy-load non-critical screens where useful. |

---

## 10. Testing Requirements

### 10.1 Unit tests — P0

Test at least:

- Treble clef note-to-staff-position mapping.
- Bass clef note-to-staff-position mapping.
- Reverse staff-position mapping.
- Note-range validation.
- Question generation for each clef mode.
- Reasonably balanced random note distribution.
- Answer validation.
- Accuracy calculation.
- Average response-time calculation.
- Streak calculation.
- Session completion behavior.
- Import-data validation.

### 10.2 Integration tests — P0

Verify:

- User can configure and start a practice session.
- A question is rendered and an answer can be submitted.
- Feedback is displayed and the next question can be opened.
- A completed session is saved.
- Progress screen reflects the saved session.
- Settings persist after reload.
- Reset data works only after confirmation.

### 10.3 PWA tests — P0

Verify:

- Manifest is valid.
- Service worker registers successfully in a production build.
- App shell loads after the first successful online load.
- Core practice works in airplane mode/offline mode.
- Practice history remains available offline.
- A new service-worker version can update without corrupting local user data.

### 10.4 Manual acceptance checks

Test at least:

- Desktop: approximately 1366 × 768.
- Mobile: approximately 390 × 844.
- Narrow mobile: approximately 320 px viewport width.
- Light and dark themes if both are implemented.
- Keyboard-only interaction.
- Touch interaction.
- Reload during and after a session; define and verify expected behavior for an interrupted session.

---

## 11. Acceptance Criteria

The MVP is accepted only when all P0 requirements are met.

1. A user can open the app and start a practice session without creating an account.
2. A user can select Treble Clef, Bass Clef, or Both.
3. The app displays correctly positioned notes on a five-line staff.
4. The user can answer using either multiple-choice controls or A–G keyboard input.
5. The app gives immediate and unambiguous feedback.
6. The app prevents duplicate submissions for one question.
7. A completed session displays accuracy, average response time, and longest streak.
8. Completed session history and settings persist after reload.
9. The app can be installed as a PWA where the platform supports installation.
10. After the first successful load, the app can be reopened and core practice can be completed offline.
11. Note mapping is covered by automated tests for both clefs.
12. The main screens work on mobile and desktop without horizontal scrolling.
13. No account, backend, external API, analytics, or tracking is required for core functionality.

---

## 12. Future Roadmap

These are planned extension points, not MVP commitments.

### V2 — Fluency and adaptive practice

- Speed Training with 30/60/120-second modes.
- Ledger lines.
- Accidentals: sharp, flat, and natural.
- Weak-note practice.
- Per-note accuracy and response-time analysis.
- Spaced repetition.
- Session review.

### V3 — Reading and instrument support

- Multi-note sequences and short melodies.
- Piano keyboard mapping.
- Optional synthesized note playback.
- Written pitch versus concert pitch.
- Instrument-specific ranges, including Bb soprano saxophone.
- Ear-training exercises.

---

## 13. Implementation Instructions for OpenCode

Follow this sequence. Do not attempt to implement the entire future roadmap.

### Phase 1 — Repository inspection and plan

1. Inspect the existing repository, package manager, framework, and conventions.
2. Identify whether the project is empty or already contains an application.
3. Propose a concise implementation plan and directory structure.
4. Do not replace existing working infrastructure without a clear reason.
5. Record important technology decisions.

### Phase 2 — Domain logic first

1. Implement note identity and clef mapping.
2. Implement note-range and question-generation logic.
3. Implement answer validation and scoring.
4. Add unit tests for music mapping and exercise logic.
5. Verify reference-note tests before building the full UI.

### Phase 3 — Core user experience

1. Implement application navigation and responsive layout.
2. Implement practice configuration.
3. Implement notation rendering.
4. Implement answer input and feedback.
5. Implement session summary.

### Phase 4 — Local data and progress

1. Implement IndexedDB persistence.
2. Save completed sessions and question-level results.
3. Implement the progress screen.
4. Implement settings and reset-data confirmation.

### Phase 5 — PWA

1. Add manifest and icons.
2. Add service-worker registration and caching.
3. Implement offline fallback and update handling.
4. Verify core practice works offline in a production build.

### Phase 6 — Verification and handover

1. Run all automated tests.
2. Run linting and type checks if configured.
3. Build the production application.
4. Fix all P0 issues.
5. Test responsive layouts and offline behavior.
6. Update README with installation, development, build, deployment, and PWA testing instructions.
7. Provide a concise implementation report listing completed requirements, known limitations, and deferred P1/P2 items.

### Important implementation constraints

- Implement MVP only. Do not silently expand scope.
- Do not create fake progress data in production.
- Do not claim offline support until it has been tested against a production build.
- Do not use manually authored note images in place of notation rendering.
- Do not approximate clef mappings; use tested music-theory logic.
- If a requirement is ambiguous, choose the simplest correct implementation and document the decision.
- Keep the app deployable as a static site on services such as GitHub Pages or Cloudflare Pages. Configure the base path correctly if the chosen host requires it.

---

## 14. Definition of Done

The implementation is done when:

- All P0 requirements and acceptance criteria pass.
- Automated tests for note mapping and exercise logic pass.
- Production build completes successfully.
- PWA installation and offline core flow have been verified.
- README explains how to run, build, test, and deploy the app.
- No known critical or high-severity defects remain.
- Deferred features are documented rather than partially or misleadingly implemented.
