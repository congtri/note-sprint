import {
  ANSWER_MODES,
  QUESTION_COUNT_OPTIONS,
  type AnswerMode,
  type QuestionCount,
} from '../domain/exercise';
import {
  MAX_STAFF_POSITION,
  MIN_STAFF_POSITION,
  isValidRange,
  isNoteLetter,
  type Clef,
  type ClefMode,
  type NoteRange,
} from '../domain/notes';
import { isLanguage } from '../i18n/language';
import { createDefaultSettings } from './defaults';
import type {
  AppSettings,
  ExportBundle,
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
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : base.soundEnabled,
    reduceMotion: typeof raw.reduceMotion === 'boolean' ? raw.reduceMotion : base.reduceMotion,
    updatedAt: isIsoDateString(raw.updatedAt) ? raw.updatedAt : base.updatedAt,
  };
}

export function validateSettings(raw: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(raw)) return ['settings must be an object'];
  if (raw.id !== 'settings') errors.push('settings.id must be "settings"');
  // Older exports predate the language field; accept them as English.
  if (raw.language !== undefined && !isLanguage(raw.language)) {
    errors.push('settings.language is invalid');
  }
  if (!isTheme(raw.theme)) errors.push('settings.theme is invalid');
  if (raw.noteSound !== undefined && !isNoteSound(raw.noteSound)) {
    errors.push('settings.noteSound is invalid');
  }
  if (!isClefMode(raw.defaultClef)) errors.push('settings.defaultClef is invalid');
  if (!isNoteRange(raw.defaultNoteRange)) errors.push('settings.defaultNoteRange is invalid');
  if (!isQuestionCount(raw.defaultQuestionCount)) {
    errors.push('settings.defaultQuestionCount is invalid');
  }
  if (!isAnswerMode(raw.defaultAnswerMode)) errors.push('settings.defaultAnswerMode is invalid');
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
  if (!isIntegerInRange(raw.octave, 0, 9)) errors.push('result.octave is invalid');
  if (
    !isIntegerInRange(raw.staffPosition, MIN_STAFF_POSITION, MAX_STAFF_POSITION)
  ) {
    errors.push('result.staffPosition is invalid');
  }
  if (!isNoteLetter(raw.userAnswer)) errors.push('result.userAnswer is invalid');
  if (
    raw.userAnswerOctave !== undefined &&
    raw.userAnswerOctave !== null &&
    !isIntegerInRange(raw.userAnswerOctave, 0, 9)
  ) {
    errors.push('result.userAnswerOctave is invalid');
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
      sessions: sessions as PracticeSession[],
      results: results as PracticeQuestionResultRecord[],
    },
  };
}
