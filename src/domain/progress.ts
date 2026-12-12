import type { QuestionResult } from '../domain/exercise';
import {
  NOTE_LETTERS,
  staffPositionOf,
  type Accidental,
  type Clef,
  type NoteLetter,
} from '../domain/notes';
import type {
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../storage/types';

export interface OverallStats {
  totalSessions: number;
  totalQuestions: number;
  totalCorrect: number;
  /** Fraction between 0 and 1. */
  accuracy: number;
  averageResponseTimeMs: number;
}

export function calculateOverallStats(
  sessions: readonly PracticeSession[],
  results: readonly PracticeQuestionResultRecord[],
): OverallStats {
  const totalQuestions = results.length;
  const totalCorrect = results.filter((result) => result.isCorrect).length;
  const totalTime = results.reduce((sum, result) => sum + result.responseTimeMs, 0);

  return {
    totalSessions: sessions.length,
    totalQuestions,
    totalCorrect,
    accuracy: totalQuestions === 0 ? 0 : totalCorrect / totalQuestions,
    averageResponseTimeMs: totalQuestions === 0 ? 0 : Math.round(totalTime / totalQuestions),
  };
}

export interface NoteAccuracy {
  clef: Clef;
  letter: NoteLetter;
  octave: number;
  accidental?: Accidental;
  attempts: number;
  correct: number;
  /** Fraction between 0 and 1. */
  accuracy: number;
  averageResponseTimeMs: number;
}

/** Accuracy grouped by exact note identity (letter + accidental + octave) and clef. */
export function calculateNoteAccuracy(
  results: readonly PracticeQuestionResultRecord[],
): NoteAccuracy[] {
  const groups = new Map<string, NoteAccuracy & { totalTime: number }>();

  for (const result of results) {
    const accidental = result.accidental ?? undefined;
    const key = `${result.clef}:${result.noteLetter}${accidental ?? ''}${result.octave}`;
    const group = groups.get(key) ?? {
      clef: result.clef,
      letter: result.noteLetter,
      octave: result.octave,
      ...(accidental ? { accidental } : {}),
      attempts: 0,
      correct: 0,
      accuracy: 0,
      averageResponseTimeMs: 0,
      totalTime: 0,
    };
    group.attempts += 1;
    group.totalTime += result.responseTimeMs;
    if (result.isCorrect) group.correct += 1;
    groups.set(key, group);
  }

  return [...groups.values()]
    .map(({ totalTime, ...group }) => ({
      ...group,
      accuracy: group.attempts === 0 ? 0 : group.correct / group.attempts,
      averageResponseTimeMs: group.attempts === 0 ? 0 : Math.round(totalTime / group.attempts),
    }))
    .sort((a, b) => {
      if (a.clef !== b.clef) return a.clef === 'treble' ? -1 : 1;
      const letterDiff = NOTE_LETTERS.indexOf(a.letter) - NOTE_LETTERS.indexOf(b.letter);
      if (letterDiff !== 0) return letterDiff;
      const accidentalDiff = (a.accidental ?? '').localeCompare(b.accidental ?? '');
      return accidentalDiff !== 0 ? accidentalDiff : a.octave - b.octave;
    });
}

export const WEAK_NOTE_MIN_SAMPLES = 5;
const WEAK_NOTE_ACCURACY_THRESHOLD = 0.85;

/**
 * Weak notes are only reported once a note has enough attempts. A single
 * mistake never makes a note "weak".
 */
export function findWeakNotes(
  results: readonly PracticeQuestionResultRecord[],
  options: { minSamples?: number; limit?: number; threshold?: number } = {},
): NoteAccuracy[] {
  const minSamples = options.minSamples ?? WEAK_NOTE_MIN_SAMPLES;
  const limit = options.limit ?? 6;
  const threshold = options.threshold ?? WEAK_NOTE_ACCURACY_THRESHOLD;

  return calculateNoteAccuracy(results)
    .filter((note) => note.attempts >= minSamples && note.accuracy < threshold)
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)
    .slice(0, limit);
}

export interface WeakNoteTarget {
  clef: Clef;
  staffPosition: number;
  accidental?: Accidental;
}

/** Converts weak-note stats into practice targets. */
export function weakNoteTargets(notes: readonly NoteAccuracy[]): WeakNoteTarget[] {
  const targets: WeakNoteTarget[] = [];
  const seen = new Set<string>();
  for (const note of notes) {
    const staffPosition = staffPositionOf(
      { letter: note.letter, octave: note.octave },
      note.clef,
    );
    const key = `${note.clef}:${staffPosition}:${note.accidental ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push({
      clef: note.clef,
      staffPosition,
      ...(note.accidental ? { accidental: note.accidental } : {}),
    });
  }
  return targets;
}

export interface DailySummary {
  sessions: number;
  questions: number;
  correct: number;
  accuracy: number;
}

export function calculateDailySummary(
  sessions: readonly PracticeSession[],
  results: readonly PracticeQuestionResultRecord[],
  now: Date = new Date(),
): DailySummary {
  const today = now.toDateString();
  const todaysSessions = sessions.filter(
    (session) => new Date(session.startedAt).toDateString() === today,
  );
  const todaysResults = results.filter(
    (result) => new Date(result.answeredAt).toDateString() === today,
  );
  const correct = todaysResults.filter((result) => result.isCorrect).length;

  return {
    sessions: todaysSessions.length,
    questions: todaysResults.length,
    correct,
    accuracy: todaysResults.length === 0 ? 0 : correct / todaysResults.length,
  };
}

/**
 * Maps in-memory session results to the stored record shape.
 */
export function toStoredResults(
  sessionId: string,
  results: readonly QuestionResult[],
  makeId: () => string,
): PracticeQuestionResultRecord[] {
  return results.map((result, index) => ({
    id: makeId(),
    sessionId,
    sequenceNumber: index + 1,
    clef: result.question.clef,
    noteLetter: result.question.note.letter,
    octave: result.question.note.octave,
    accidental: result.question.note.accidental ?? null,
    staffPosition: result.question.staffPosition,
    userAnswer: result.userAnswer?.letter ?? null,
    userAnswerOctave: result.userAnswer?.octave ?? null,
    userAnswerAccidental: result.userAnswer?.accidental ?? null,
    isCorrect: result.isCorrect,
    timedOut: result.timedOut,
    responseTimeMs: Math.max(0, Math.round(result.responseTimeMs)),
    answeredAt: result.answeredAt,
  }));
}

/** Minimum sample size before a session can count as a personal best. */
export const MIN_BEST_SAMPLE = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

function startOfLocalDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Stable day number (UTC-normalised) so day differences survive DST. */
function dayNumber(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
  );
}

export interface DailyTrendPoint {
  /** Local calendar day, `YYYY-MM-DD`. */
  date: string;
  questions: number;
  correct: number;
  /** Fraction between 0 and 1. */
  accuracy: number;
  averageResponseTimeMs: number;
}

/**
 * Daily accuracy/questions for the last `days` days (oldest first, today last).
 * Only answered questions are counted, matching the rest of the progress data.
 */
export function calculateDailyTrend(
  sessions: readonly PracticeSession[],
  results: readonly PracticeQuestionResultRecord[],
  days = 14,
  now: Date = new Date(),
): DailyTrendPoint[] {
  const safeDays = Math.max(1, Math.min(90, Math.round(days)));
  const today = startOfLocalDay(now);
  const points: DailyTrendPoint[] = [];
  const byDate = new Map<string, DailyTrendPoint>();
  let totalTime = new Map<string, number>();

  for (let offset = safeDays - 1; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(date.getDate() - offset);
    const key = localDateKey(date);
    const point: DailyTrendPoint = {
      date: key,
      questions: 0,
      correct: 0,
      accuracy: 0,
      averageResponseTimeMs: 0,
    };
    byDate.set(key, point);
    points.push(point);
    totalTime.set(key, 0);
  }

  // Sessions are accepted so callers can pass history without filtering
  // results; questions themselves come from per-question records.
  void sessions;

  for (const result of results) {
    const key = localDateKey(new Date(result.answeredAt));
    const point = byDate.get(key);
    if (!point) continue;
    point.questions += 1;
    if (result.isCorrect) point.correct += 1;
    totalTime.set(key, (totalTime.get(key) ?? 0) + Math.max(0, result.responseTimeMs));
  }

  for (const point of points) {
    point.accuracy = point.questions === 0 ? 0 : point.correct / point.questions;
    point.averageResponseTimeMs =
      point.questions === 0
        ? 0
        : Math.round((totalTime.get(point.date) ?? 0) / point.questions);
  }

  return points;
}

export interface PracticeStreak {
  /** Consecutive days with at least one completed session, up to today/yesterday. */
  current: number;
  longest: number;
  practicedToday: boolean;
}

/** Streak of days with at least one completed session. */
export function calculatePracticeStreak(
  sessions: readonly PracticeSession[],
  now: Date = new Date(),
): PracticeStreak {
  const days = new Set<number>();
  for (const session of sessions) {
    if (session.status !== 'completed') continue;
    days.add(dayNumber(new Date(session.startedAt)));
  }

  const todayNumber = dayNumber(now);
  const practicedToday = days.has(todayNumber);

  let current = 0;
  let cursor = practicedToday ? todayNumber : todayNumber - 1;
  while (days.has(cursor)) {
    current += 1;
    cursor -= 1;
  }

  const sorted = [...days].sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  let previous: number | null = null;
  for (const day of sorted) {
    run = previous !== null && day - previous === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  return { current, longest, practicedToday };
}

export interface SessionBest {
  value: number;
  answeredCount: number;
  completedAt: string;
}

export interface AnswerBest {
  responseTimeMs: number;
  letter: NoteLetter;
  octave: number;
  accidental?: Accidental;
  answeredAt: string;
}

export interface PersonalBests {
  bestAccuracy: SessionBest | null;
  fastestAverage: SessionBest | null;
  longestStreak: SessionBest | null;
  fastestAnswer: AnswerBest | null;
}

/**
 * Best completed-session results, using a minimum sample so a lucky 1–2
 * answer session cannot claim a personal best.
 */
export function calculatePersonalBests(
  sessions: readonly PracticeSession[],
  results: readonly PracticeQuestionResultRecord[],
): PersonalBests {
  let bestAccuracy: SessionBest | null = null;
  let fastestAverage: SessionBest | null = null;
  let longestStreak: SessionBest | null = null;

  for (const session of sessions) {
    if (session.status !== 'completed' || session.answeredCount < MIN_BEST_SAMPLE) continue;

    if (!bestAccuracy || session.accuracy > bestAccuracy.value) {
      bestAccuracy = {
        value: session.accuracy,
        answeredCount: session.answeredCount,
        completedAt: session.completedAt,
      };
    }
    if (
      session.averageResponseTimeMs > 0 &&
      (!fastestAverage || session.averageResponseTimeMs < fastestAverage.value)
    ) {
      fastestAverage = {
        value: session.averageResponseTimeMs,
        answeredCount: session.answeredCount,
        completedAt: session.completedAt,
      };
    }
    if (!longestStreak || session.longestStreak > longestStreak.value) {
      longestStreak = {
        value: session.longestStreak,
        answeredCount: session.answeredCount,
        completedAt: session.completedAt,
      };
    }
  }

  let fastestAnswer: AnswerBest | null = null;
  for (const result of results) {
    if (!result.isCorrect || result.responseTimeMs <= 0) continue;
    if (!fastestAnswer || result.responseTimeMs < fastestAnswer.responseTimeMs) {
      fastestAnswer = {
        responseTimeMs: result.responseTimeMs,
        letter: result.noteLetter,
        octave: result.octave,
        ...(result.accidental ? { accidental: result.accidental } : {}),
        answeredAt: result.answeredAt,
      };
    }
  }

  return { bestAccuracy, fastestAverage, longestStreak, fastestAnswer };
}

export interface ReviewNote extends NoteAccuracy {
  lastAnsweredAt: string;
  daysSince: number;
  intervalDays: number;
}

interface ReviewGroup extends NoteAccuracy {
  lastAnsweredAt: string;
  totalTime: number;
}

/**
 * Lightweight spaced repetition: a note becomes due again after an interval
 * derived from its accuracy (strong notes wait longer, weak notes return
 * quickly). The schedule is derived from history, so no extra storage or
 * migration is needed.
 */
export function calculateReviewNotes(
  results: readonly PracticeQuestionResultRecord[],
  now: Date = new Date(),
  options: { limit?: number } = {},
): ReviewNote[] {
  const groups = new Map<string, ReviewGroup>();
  for (const result of results) {
    const accidental = result.accidental ?? undefined;
    const key = `${result.clef}:${result.noteLetter}${accidental ?? ''}${result.octave}`;
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        clef: result.clef,
        letter: result.noteLetter,
        octave: result.octave,
        ...(accidental ? { accidental } : {}),
        attempts: 1,
        correct: result.isCorrect ? 1 : 0,
        accuracy: 0,
        averageResponseTimeMs: 0,
        totalTime: Math.max(0, result.responseTimeMs),
        lastAnsweredAt: result.answeredAt,
      });
      continue;
    }
    existing.attempts += 1;
    if (result.isCorrect) existing.correct += 1;
    existing.totalTime += Math.max(0, result.responseTimeMs);
    if (Date.parse(result.answeredAt) > Date.parse(existing.lastAnsweredAt)) {
      existing.lastAnsweredAt = result.answeredAt;
    }
  }

  const todayNumber = dayNumber(now);
  const due: ReviewNote[] = [];

  for (const group of groups.values()) {
    const accuracy = group.attempts === 0 ? 0 : group.correct / group.attempts;
    const intervalDays =
      accuracy >= 0.95 ? 14 : accuracy >= 0.85 ? 7 : accuracy >= 0.7 ? 3 : accuracy >= 0.5 ? 1 : 0;
    const daysSince = Math.max(
      0,
      todayNumber - dayNumber(new Date(group.lastAnsweredAt)),
    );
    if (daysSince < intervalDays) continue;

    due.push({
      clef: group.clef,
      letter: group.letter,
      octave: group.octave,
      ...(group.accidental ? { accidental: group.accidental } : {}),
      attempts: group.attempts,
      correct: group.correct,
      accuracy,
      averageResponseTimeMs:
        group.attempts === 0 ? 0 : Math.round(group.totalTime / group.attempts),
      lastAnsweredAt: group.lastAnsweredAt,
      daysSince,
      intervalDays,
    });
  }

  return due
    .sort(
      (a, b) =>
        b.daysSince - b.intervalDays - (a.daysSince - a.intervalDays) ||
        a.accuracy - b.accuracy ||
        a.daysSince - b.daysSince,
    )
    .slice(0, options.limit ?? 8);
}

/** Converts missed in-memory questions into deduplicated practice targets. */
export function targetsFromQuestionResults(
  results: readonly QuestionResult[],
): WeakNoteTarget[] {
  const targets: WeakNoteTarget[] = [];
  const seen = new Set<string>();
  for (const result of results) {
    const key = `${result.question.clef}:${result.question.staffPosition}:${
      result.question.note.accidental ?? ''
    }`;
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push({
      clef: result.question.clef,
      staffPosition: result.question.staffPosition,
      ...(result.question.note.accidental
        ? { accidental: result.question.note.accidental }
        : {}),
    });
  }
  return targets;
}
