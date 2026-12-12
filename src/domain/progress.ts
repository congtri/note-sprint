import type { QuestionResult } from '../domain/exercise';
import {
  NOTE_LETTERS,
  staffPositionOf,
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
  attempts: number;
  correct: number;
  /** Fraction between 0 and 1. */
  accuracy: number;
  averageResponseTimeMs: number;
}

/** Accuracy grouped by exact note identity (letter + octave) and clef. */
export function calculateNoteAccuracy(
  results: readonly PracticeQuestionResultRecord[],
): NoteAccuracy[] {
  const groups = new Map<string, NoteAccuracy & { totalTime: number }>();

  for (const result of results) {
    const key = `${result.clef}:${result.noteLetter}${result.octave}`;
    const group = groups.get(key) ?? {
      clef: result.clef,
      letter: result.noteLetter,
      octave: result.octave,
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
      return letterDiff !== 0 ? letterDiff : a.octave - b.octave;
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
    const key = `${note.clef}:${staffPosition}`;
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push({ clef: note.clef, staffPosition });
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
    staffPosition: result.question.staffPosition,
    userAnswer: result.userAnswer.letter,
    userAnswerOctave: result.userAnswer.octave,
    isCorrect: result.isCorrect,
    responseTimeMs: Math.max(0, Math.round(result.responseTimeMs)),
    answeredAt: result.answeredAt,
  }));
}
