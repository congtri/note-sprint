import {
  ACCIDENTAL_MODES,
  ANSWER_MODES,
  QUESTION_COUNT_OPTIONS,
  SESSION_DURATION_OPTIONS,
  SESSION_MODES,
  TIME_LIMIT_OPTIONS,
  type AccidentalMode,
  type AnswerMode,
  type QuestionCount,
  type SessionDurationSec,
  type SessionMode,
  type TimeLimitSec,
} from '../domain/exercise';
import {
  MAX_STAFF_POSITION,
  MIN_STAFF_POSITION,
  isAccidental,
  isKeySignatureName,
  isTranspositionSemitones,
  isValidRange,
  isNoteLetter,
  type Clef,
  type ClefMode,
  type KeySignatureName,
  type Note,
  type NoteRange,
} from '../domain/notes';
import type { ExerciseConfig, Question, QuestionResult } from '../domain/exercise';
import { isLanguage } from '../i18n/language';
import { DAILY_GOAL_OPTIONS, FLASHCARD_REVEAL_OPTIONS, NOTE_NAMING_OPTIONS } from './types';
import { createDefaultSettings } from './defaults';
import type {
  ActiveSessionSnapshot,
  AppSettings,
  DailyGoalQuestions,
  ExportBundle,
  FlashcardRevealSec,
  NoteNaming,
  PracticePreset,
  PracticeQuestionResultRecord,
  PracticeSession,
  NoteSound,
  SessionStatus,
  ThemePreference,
} from './types';

const THEMES: readonly ThemePreference[] = ['light', 'dark', 'system'];
const NOTE_SOUNDS: readonly NoteSound[] = ['piano', 'synth'];
const CLEF_MODES: readonly ClefMode[] = ['treble', 'bass', 'both'];
const CLEFS: readonly Clef[] = ['treble', 'bass'];
const SESSION_STATUSES: readonly SessionStatus[] = ['completed', 'abandoned'];
const MAX_PRESETS = 20;
const MAX_PRESET_NAME = 40;

const MAX_SESSIONS = 20000;
const MAX_RESULTS = 200000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIsoDateString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && !Number.isNaN(Date.parse(value));
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

export function isTheme(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}

export function isNoteSound(value: unknown): value is NoteSound {
  return typeof value === 'string' && (NOTE_SOUNDS as readonly string[]).includes(value);
}

export function isClefMode(value: unknown): value is ClefMode {
  return typeof value === 'string' && (CLEF_MODES as readonly string[]).includes(value);
}

export function isClef(value: unknown): value is Clef {
  return typeof value === 'string' && (CLEFS as readonly string[]).includes(value);
}

export function isQuestionCount(value: unknown): value is QuestionCount {
  return (
    typeof value === 'string'
      ? value === 'unlimited'
      : (QUESTION_COUNT_OPTIONS as readonly unknown[]).includes(value)
  );
}

export function isAnswerMode(value: unknown): value is AnswerMode {
  return typeof value === 'string' && (ANSWER_MODES as readonly string[]).includes(value);
}

export function isSessionStatus(value: unknown): value is SessionStatus {
  return typeof value === 'string' && (SESSION_STATUSES as readonly string[]).includes(value);
}

export function isTimeLimitSec(value: unknown): value is TimeLimitSec {
  return typeof value === 'number' && (TIME_LIMIT_OPTIONS as readonly number[]).includes(value);
}

export function isFlashcardRevealSec(value: unknown): value is FlashcardRevealSec {
  return (
    typeof value === 'number' &&
    (FLASHCARD_REVEAL_OPTIONS as readonly number[]).includes(value)
  );
}

export function isSessionMode(value: unknown): value is SessionMode {
  return typeof value === 'string' && (SESSION_MODES as readonly string[]).includes(value);
}

export function isSessionDurationSec(value: unknown): value is SessionDurationSec {
  return (
    typeof value === 'number' &&
    (SESSION_DURATION_OPTIONS as readonly number[]).includes(value)
  );
}

export function isAccidentalMode(value: unknown): value is AccidentalMode {
  return (
    typeof value === 'string' &&
    (ACCIDENTAL_MODES as readonly string[]).includes(value)
  );
}

export function isKeySignature(value: unknown): value is KeySignatureName {
  return isKeySignatureName(value);
}

export function isNoteNaming(value: unknown): value is NoteNaming {
  return typeof value === 'string' && (NOTE_NAMING_OPTIONS as readonly string[]).includes(value);
}

export function isDailyGoalQuestions(value: unknown): value is DailyGoalQuestions {
  return (
    typeof value === 'number' && (DAILY_GOAL_OPTIONS as readonly number[]).includes(value)
  );
}

export function isPracticePreset(value: unknown): value is PracticePreset {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    value.name.length <= MAX_PRESET_NAME &&
    isClefMode(value.clefMode) &&
    isNoteRange(value.noteRange) &&
    isQuestionCount(value.questionCount) &&
    isAnswerMode(value.answerMode) &&
    isTimeLimitSec(value.timeLimitSec) &&
    isSessionMode(value.sessionMode) &&
    isSessionDurationSec(value.sessionDurationSec) &&
    isAccidentalMode(value.accidentalMode) &&
    isKeySignature(value.keySignature) &&
    isTranspositionSemitones(value.transposition)
  );
}

function isNoteShape(value: unknown): value is Note {
  return (
    isRecord(value) &&
    isNoteLetter(value.letter) &&
    isIntegerInRange(value.octave, 0, 9) &&
    (value.accidental === undefined ||
      value.accidental === null ||
      isAccidental(value.accidental))
  );
}

function isQuestionShape(value: unknown): value is Question {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isClef(value.clef) &&
    isNoteShape(value.note) &&
    isIntegerInRange(value.staffPosition, MIN_STAFF_POSITION, MAX_STAFF_POSITION) &&
    Array.isArray(value.choices) &&
    value.choices.length > 0 &&
    value.choices.every(isNoteShape)
  );
}

function isQuestionResultShape(value: unknown): value is QuestionResult {
  return (
    isRecord(value) &&
    isQuestionShape(value.question) &&
    (value.userAnswer === null || isNoteShape(value.userAnswer)) &&
    typeof value.isCorrect === 'boolean' &&
    isFiniteNumber(value.responseTimeMs) &&
    value.responseTimeMs >= 0 &&
    isIsoDateString(value.answeredAt) &&
    (value.timedOut === undefined || typeof value.timedOut === 'boolean')
  );
}

function isExerciseConfigShape(value: unknown): value is ExerciseConfig {
  if (!isRecord(value)) return false;
  if (!isClefMode(value.clefMode)) return false;
  if (!isNoteRange(value.noteRange)) return false;
  if (!isQuestionCount(value.questionCount)) return false;
  if (!isAnswerMode(value.answerMode)) return false;
  if (!isTimeLimitSec(value.timeLimitSec)) return false;
  if (value.sessionMode !== undefined && !isSessionMode(value.sessionMode)) return false;
  if (
    value.sessionDurationSec !== undefined &&
    !isSessionDurationSec(value.sessionDurationSec)
  ) {
    return false;
  }
  if (value.accidentalMode !== undefined && !isAccidentalMode(value.accidentalMode)) {
    return false;
  }
  if (value.keySignature !== undefined && !isKeySignature(value.keySignature)) {
    return false;
  }
  if (
    value.transposition !== undefined &&
    !isTranspositionSemitones(value.transposition)
  ) {
    return false;
  }
  if (value.targets !== undefined) {
    if (!Array.isArray(value.targets)) return false;
    if (
      !value.targets.every(
        (target) =>
          isRecord(target) &&
          isClef(target.clef) &&
          isIntegerInRange(target.staffPosition, MIN_STAFF_POSITION, MAX_STAFF_POSITION) &&
          (target.accidental === undefined || isAccidental(target.accidental)),
      )
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Lenient parser for the in-progress session snapshot. A corrupt snapshot is
 * simply ignored, so it can never block the app from opening.
 */
export function parseActiveSession(raw: unknown): ActiveSessionSnapshot | null {
  if (!isRecord(raw)) return null;
  if (raw.id !== 'active') return null;
  if (!isNonEmptyString(raw.sessionId)) return null;
  if (!isIsoDateString(raw.startedAt) || !isIsoDateString(raw.savedAt)) return null;
  if (!isExerciseConfigShape(raw.config)) return null;
  if (!Array.isArray(raw.results)) return null;
  if (!raw.results.every(isQuestionResultShape)) return null;
  if (raw.question !== null && !isQuestionShape(raw.question)) return null;
  if (raw.feedback !== null && !isQuestionResultShape(raw.feedback)) return null;

  const config = raw.config;
  return {
    id: 'active',
    sessionId: raw.sessionId,
    startedAt: raw.startedAt,
    savedAt: raw.savedAt,
    config: {
      clefMode: config.clefMode,
      noteRange: { ...config.noteRange },
      questionCount: config.questionCount,
      answerMode: config.answerMode,
      timeLimitSec: config.timeLimitSec,
      sessionMode: config.sessionMode ?? 'questions',
      sessionDurationSec: config.sessionDurationSec ?? 60,
      accidentalMode: config.accidentalMode ?? 'none',
      keySignature: config.keySignature ?? 'C',
      transposition: config.transposition ?? 0,
      targets: config.targets?.map((target) => ({ ...target })),
    },
    results: raw.results.map((result) => ({
      ...result,
      timedOut: result.timedOut ?? false,
    })),
    question: raw.question ?? null,
    feedback: raw.feedback
      ? { ...raw.feedback, timedOut: raw.feedback.timedOut ?? false }
      : null,
  };
}

function isNoteRange(value: unknown): value is NoteRange {
  return (
    isRecord(value) &&
    typeof value.min === 'number' &&
    typeof value.max === 'number' &&
    isValidRange({ min: value.min, max: value.max })
  );
}

/**
 * Leniently parse a stored settings record. Unknown or malformed fields fall
 * back to defaults so corrupt local data can never break the app.
 */
export function parseSettings(raw: unknown): AppSettings {
  const base = createDefaultSettings();
  if (!isRecord(raw)) return base;

  return {
    id: 'settings',
    language: isLanguage(raw.language) ? raw.language : base.language,
    theme: isTheme(raw.theme) ? raw.theme : base.theme,
    noteSound: isNoteSound(raw.noteSound) ? raw.noteSound : base.noteSound,
    noteNaming: isNoteNaming(raw.noteNaming) ? raw.noteNaming : base.noteNaming,
    dailyGoalQuestions: isDailyGoalQuestions(raw.dailyGoalQuestions)
      ? raw.dailyGoalQuestions
      : base.dailyGoalQuestions,
    autoAdvance: typeof raw.autoAdvance === 'boolean' ? raw.autoAdvance : base.autoAdvance,
    flashcardRevealSec: isFlashcardRevealSec(raw.flashcardRevealSec)
      ? raw.flashcardRevealSec
      : base.flashcardRevealSec,
    presets: Array.isArray(raw.presets)
      ? raw.presets.filter(isPracticePreset).slice(0, MAX_PRESETS)
      : base.presets,
    defaultClef: isClefMode(raw.defaultClef) ? raw.defaultClef : base.defaultClef,
    defaultNoteRange: isNoteRange(raw.defaultNoteRange)
      ? { min: raw.defaultNoteRange.min, max: raw.defaultNoteRange.max }
      : base.defaultNoteRange,
    defaultQuestionCount: isQuestionCount(raw.defaultQuestionCount)
      ? raw.defaultQuestionCount
      : base.defaultQuestionCount,
    defaultAnswerMode: isAnswerMode(raw.defaultAnswerMode)
      ? raw.defaultAnswerMode
      : base.defaultAnswerMode,
    defaultTimeLimitSec: isTimeLimitSec(raw.defaultTimeLimitSec)
      ? raw.defaultTimeLimitSec
      : base.defaultTimeLimitSec,
    defaultSessionMode: isSessionMode(raw.defaultSessionMode)
      ? raw.defaultSessionMode
      : base.defaultSessionMode,
    defaultSessionDurationSec: isSessionDurationSec(raw.defaultSessionDurationSec)
      ? raw.defaultSessionDurationSec
      : base.defaultSessionDurationSec,
    defaultAccidentalMode: isAccidentalMode(raw.defaultAccidentalMode)
      ? raw.defaultAccidentalMode
      : base.defaultAccidentalMode,
    defaultKeySignature: isKeySignature(raw.defaultKeySignature)
      ? raw.defaultKeySignature
      : base.defaultKeySignature,
    defaultTransposition: isTranspositionSemitones(raw.defaultTransposition)
      ? raw.defaultTransposition
      : base.defaultTransposition,
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : base.soundEnabled,
    reduceMotion: typeof raw.reduceMotion === 'boolean' ? raw.reduceMotion : base.reduceMotion,
    updatedAt: isIsoDateString(raw.updatedAt) ? raw.updatedAt : base.updatedAt,
  };
}

export function validateSettings(raw: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(raw)) return ['settings must be an object'];
  if (raw.id !== 'settings') errors.push('settings.id must be "settings"');
  // Older exports predate the language field; accept them as the default.
  if (raw.language !== undefined && !isLanguage(raw.language)) {
    errors.push('settings.language is invalid');
  }
  if (!isTheme(raw.theme)) errors.push('settings.theme is invalid');
  if (raw.noteSound !== undefined && !isNoteSound(raw.noteSound)) {
    errors.push('settings.noteSound is invalid');
  }
  // New settings are optional in older exports and fall back to defaults.
  if (raw.noteNaming !== undefined && !isNoteNaming(raw.noteNaming)) {
    errors.push('settings.noteNaming is invalid');
  }
  if (raw.dailyGoalQuestions !== undefined && !isDailyGoalQuestions(raw.dailyGoalQuestions)) {
    errors.push('settings.dailyGoalQuestions is invalid');
  }
  if (raw.autoAdvance !== undefined && typeof raw.autoAdvance !== 'boolean') {
    errors.push('settings.autoAdvance must be a boolean');
  }
  if (raw.flashcardRevealSec !== undefined && !isFlashcardRevealSec(raw.flashcardRevealSec)) {
    errors.push('settings.flashcardRevealSec is invalid');
  }
  if (raw.presets !== undefined) {
    if (!Array.isArray(raw.presets)) {
      errors.push('settings.presets must be an array');
    } else {
      if (raw.presets.length > MAX_PRESETS) {
        errors.push(`settings.presets cannot contain more than ${MAX_PRESETS} items`);
      }
      raw.presets.forEach((preset, index) => {
        if (!isPracticePreset(preset)) {
          errors.push(`settings.presets[${index}] is invalid`);
        }
      });
    }
  }
  if (!isClefMode(raw.defaultClef)) errors.push('settings.defaultClef is invalid');
  if (!isNoteRange(raw.defaultNoteRange)) errors.push('settings.defaultNoteRange is invalid');
  if (!isQuestionCount(raw.defaultQuestionCount)) {
    errors.push('settings.defaultQuestionCount is invalid');
  }
  if (!isAnswerMode(raw.defaultAnswerMode)) errors.push('settings.defaultAnswerMode is invalid');
  // Older exports predate the time limit; accept them as untimed.
  if (raw.defaultTimeLimitSec !== undefined && !isTimeLimitSec(raw.defaultTimeLimitSec)) {
    errors.push('settings.defaultTimeLimitSec is invalid');
  }
  if (raw.defaultSessionMode !== undefined && !isSessionMode(raw.defaultSessionMode)) {
    errors.push('settings.defaultSessionMode is invalid');
  }
  if (
    raw.defaultSessionDurationSec !== undefined &&
    !isSessionDurationSec(raw.defaultSessionDurationSec)
  ) {
    errors.push('settings.defaultSessionDurationSec is invalid');
  }
  if (
    raw.defaultAccidentalMode !== undefined &&
    !isAccidentalMode(raw.defaultAccidentalMode)
  ) {
    errors.push('settings.defaultAccidentalMode is invalid');
  }
  if (raw.defaultKeySignature !== undefined && !isKeySignature(raw.defaultKeySignature)) {
    errors.push('settings.defaultKeySignature is invalid');
  }
  if (
    raw.defaultTransposition !== undefined &&
    !isTranspositionSemitones(raw.defaultTransposition)
  ) {
    errors.push('settings.defaultTransposition is invalid');
  }
  if (typeof raw.soundEnabled !== 'boolean') errors.push('settings.soundEnabled must be a boolean');
  if (typeof raw.reduceMotion !== 'boolean') errors.push('settings.reduceMotion must be a boolean');
  if (!isIsoDateString(raw.updatedAt)) errors.push('settings.updatedAt must be an ISO date');
  return errors;
}

export function validateSession(raw: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(raw)) return ['session must be an object'];
  if (!isNonEmptyString(raw.id)) errors.push('session.id is missing');
  if (!isIsoDateString(raw.startedAt)) errors.push('session.startedAt is invalid');
  if (!isIsoDateString(raw.completedAt)) errors.push('session.completedAt is invalid');
  if (!isClefMode(raw.clefMode)) errors.push('session.clefMode is invalid');
  if (!isNoteRange(raw.noteRange)) errors.push('session.noteRange is invalid');
  if (!isQuestionCount(raw.questionCount)) errors.push('session.questionCount is invalid');
  if (!isAnswerMode(raw.answerMode)) errors.push('session.answerMode is invalid');
  // Older stored sessions predate the time limit; treat them as untimed.
  if (raw.timeLimitSec !== undefined && !isTimeLimitSec(raw.timeLimitSec)) {
    errors.push('session.timeLimitSec is invalid');
  }
  if (raw.sessionMode !== undefined && !isSessionMode(raw.sessionMode)) {
    errors.push('session.sessionMode is invalid');
  }
  if (
    raw.sessionDurationSec !== undefined &&
    !isSessionDurationSec(raw.sessionDurationSec)
  ) {
    errors.push('session.sessionDurationSec is invalid');
  }
  if (raw.accidentalMode !== undefined && !isAccidentalMode(raw.accidentalMode)) {
    errors.push('session.accidentalMode is invalid');
  }
  if (raw.keySignature !== undefined && !isKeySignature(raw.keySignature)) {
    errors.push('session.keySignature is invalid');
  }
  if (
    raw.transposition !== undefined &&
    !isTranspositionSemitones(raw.transposition)
  ) {
    errors.push('session.transposition is invalid');
  }
  if (!isIntegerInRange(raw.correctCount, 0, Number.MAX_SAFE_INTEGER)) {
    errors.push('session.correctCount is invalid');
  }
  if (!isIntegerInRange(raw.answeredCount, 0, Number.MAX_SAFE_INTEGER)) {
    errors.push('session.answeredCount is invalid');
  }
  if (isFiniteNumber(raw.correctCount) && isFiniteNumber(raw.answeredCount)) {
    if (raw.correctCount > raw.answeredCount) {
      errors.push('session.correctCount cannot exceed answeredCount');
    }
  }
  if (!isFiniteNumber(raw.accuracy) || raw.accuracy < 0 || raw.accuracy > 1) {
    errors.push('session.accuracy must be between 0 and 1');
  }
  if (!isFiniteNumber(raw.averageResponseTimeMs) || raw.averageResponseTimeMs < 0) {
    errors.push('session.averageResponseTimeMs is invalid');
  }
  if (!isIntegerInRange(raw.longestStreak, 0, Number.MAX_SAFE_INTEGER)) {
    errors.push('session.longestStreak is invalid');
  }
  if (!isSessionStatus(raw.status)) errors.push('session.status is invalid');
  return errors;
}

export function validateResult(raw: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(raw)) return ['result must be an object'];
  if (!isNonEmptyString(raw.id)) errors.push('result.id is missing');
  if (!isNonEmptyString(raw.sessionId)) errors.push('result.sessionId is missing');
  if (!isIntegerInRange(raw.sequenceNumber, 1, Number.MAX_SAFE_INTEGER)) {
    errors.push('result.sequenceNumber is invalid');
  }
  if (!isClef(raw.clef)) errors.push('result.clef is invalid');
  if (!isNoteLetter(raw.noteLetter)) errors.push('result.noteLetter is invalid');
  if (raw.accidental !== undefined && raw.accidental !== null && !isAccidental(raw.accidental)) {
    errors.push('result.accidental is invalid');
  }
  if (!isIntegerInRange(raw.octave, 0, 9)) errors.push('result.octave is invalid');
  if (
    !isIntegerInRange(raw.staffPosition, MIN_STAFF_POSITION, MAX_STAFF_POSITION)
  ) {
    errors.push('result.staffPosition is invalid');
  }
  if (raw.userAnswer !== null && !isNoteLetter(raw.userAnswer)) {
    errors.push('result.userAnswer is invalid');
  }
  if (
    raw.userAnswerOctave !== undefined &&
    raw.userAnswerOctave !== null &&
    !isIntegerInRange(raw.userAnswerOctave, 0, 9)
  ) {
    errors.push('result.userAnswerOctave is invalid');
  }
  if (
    raw.userAnswerAccidental !== undefined &&
    raw.userAnswerAccidental !== null &&
    !isAccidental(raw.userAnswerAccidental)
  ) {
    errors.push('result.userAnswerAccidental is invalid');
  }
  if (raw.timedOut !== undefined && typeof raw.timedOut !== 'boolean') {
    errors.push('result.timedOut must be a boolean');
  }
  if (typeof raw.isCorrect !== 'boolean') errors.push('result.isCorrect must be a boolean');
  if (!isFiniteNumber(raw.responseTimeMs) || raw.responseTimeMs < 0) {
    errors.push('result.responseTimeMs is invalid');
  }
  if (!isIsoDateString(raw.answeredAt)) errors.push('result.answeredAt is invalid');
  return errors;
}

export function isSession(raw: unknown): raw is PracticeSession {
  return validateSession(raw).length === 0;
}

export function isResult(raw: unknown): raw is PracticeQuestionResultRecord {
  return validateResult(raw).length === 0;
}

export interface ImportValidationResult {
  ok: boolean;
  errors: string[];
  bundle?: ExportBundle;
}

/**
 * Validates a full import bundle before any data is written. The import only
 * accepts the exact shape produced by the export function.
 */
export function validateImportBundle(raw: unknown): ImportValidationResult {
  const errors: string[] = [];
  if (!isRecord(raw)) {
    return { ok: false, errors: ['Import file must contain a JSON object.'] };
  }

  if (raw.app !== 'music-note-trainer') {
    errors.push('Not a Music Note Trainer export (missing "app" identifier).');
  }
  if (raw.version !== 1) {
    errors.push('Unsupported export version. Only version 1 is supported.');
  }
  if (!isIsoDateString(raw.exportedAt)) {
    errors.push('exportedAt must be an ISO date string.');
  }

  errors.push(...validateSettings(raw.settings).map((error) => `settings: ${error}`));

  const sessions = Array.isArray(raw.sessions) ? raw.sessions : null;
  const results = Array.isArray(raw.results) ? raw.results : null;
  if (!sessions) errors.push('sessions must be an array.');
  if (!results) errors.push('results must be an array.');
  if (sessions && sessions.length > MAX_SESSIONS) {
    errors.push(`Too many sessions (maximum ${MAX_SESSIONS}).`);
  }
  if (results && results.length > MAX_RESULTS) {
    errors.push(`Too many results (maximum ${MAX_RESULTS}).`);
  }

  const sessionIds = new Set<string>();
  if (sessions) {
    sessions.forEach((session, index) => {
      const sessionErrors = validateSession(session);
      if (sessionErrors.length > 0) {
        errors.push(`sessions[${index}]: ${sessionErrors.join('; ')}`);
      } else if (session && isRecord(session) && typeof session.id === 'string') {
        if (sessionIds.has(session.id)) {
          errors.push(`sessions[${index}]: duplicate id "${session.id}"`);
        }
        sessionIds.add(session.id);
      }
    });
  }

  if (results) {
    const resultIds = new Set<string>();
    results.forEach((result, index) => {
      const resultErrors = validateResult(result);
      if (resultErrors.length > 0) {
        errors.push(`results[${index}]: ${resultErrors.join('; ')}`);
      } else if (result && isRecord(result) && typeof result.id === 'string') {
        if (resultIds.has(result.id)) {
          errors.push(`results[${index}]: duplicate id "${result.id}"`);
        }
        resultIds.add(result.id);
      }
      if (result && isRecord(result) && typeof result.sessionId === 'string') {
        if (sessions && !sessionIds.has(result.sessionId)) {
          errors.push(`results[${index}]: unknown sessionId "${result.sessionId}"`);
        }
      }
    });
  }

  if (errors.length > 0) {
    return { ok: false, errors: errors.slice(0, 12) };
  }

  return {
    ok: true,
    errors: [],
    bundle: {
      app: 'music-note-trainer',
      version: 1,
      exportedAt: raw.exportedAt as string,
      settings: parseSettings(raw.settings),
      sessions: (sessions as PracticeSession[]).map((session) => ({
        ...session,
        timeLimitSec: session.timeLimitSec ?? 0,
        sessionMode: session.sessionMode ?? 'questions',
        sessionDurationSec: session.sessionDurationSec ?? 60,
        accidentalMode: session.accidentalMode ?? 'none',
        keySignature: session.keySignature ?? 'C',
        transposition: session.transposition ?? 0,
      })),
      results: (results as PracticeQuestionResultRecord[]).map((result) => ({
        ...result,
        timedOut: result.timedOut ?? false,
      })),
    },
  };
}
