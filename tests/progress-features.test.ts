import { describe, expect, it } from 'vitest';
import {
  calculateDailyTrend,
  calculatePersonalBests,
  calculatePracticeStreak,
  calculateReviewNotes,
  targetsFromQuestionResults,
} from '../src/domain/progress';
import type { QuestionResult } from '../src/domain/exercise';
import type {
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../src/storage/types';

function localIso(year: number, month: number, day: number, hour = 8): string {
  return new Date(year, month - 1, day, hour, 0, 0).toISOString();
}

function makeSession(overrides: Partial<PracticeSession> = {}): PracticeSession {
  return {
    id: 'session-1',
    startedAt: localIso(2026, 5, 10),
    completedAt: localIso(2026, 5, 10, 9),
    clefMode: 'treble',
    noteRange: { min: 0, max: 8 },
    questionCount: 10,
    answerMode: 'multiple-choice',
    timeLimitSec: 0,
    correctCount: 10,
    answeredCount: 10,
    accuracy: 1,
    averageResponseTimeMs: 1000,
    longestStreak: 10,
    status: 'completed',
    ...overrides,
  };
}

function makeResult(
  overrides: Partial<PracticeQuestionResultRecord> = {},
): PracticeQuestionResultRecord {
  return {
    id: Math.random().toString(36).slice(2),
    sessionId: 'session-1',
    sequenceNumber: 1,
    clef: 'treble',
    noteLetter: 'C',
    octave: 4,
    staffPosition: -2,
    userAnswer: 'C',
    userAnswerOctave: 4,
    isCorrect: true,
    responseTimeMs: 1000,
    answeredAt: localIso(2026, 5, 10),
    ...overrides,
  };
}

describe('daily trend', () => {
  it('returns a fixed window ending today and ignores older answers', () => {
    const now = new Date(2026, 4, 10, 12);
    const trend = calculateDailyTrend(
      [],
      [
        makeResult({ isCorrect: true, responseTimeMs: 1000, answeredAt: localIso(2026, 5, 10) }),
        makeResult({ isCorrect: false, responseTimeMs: 3000, answeredAt: localIso(2026, 5, 9) }),
        makeResult({ isCorrect: true, responseTimeMs: 2000, answeredAt: localIso(2026, 5, 9) }),
        makeResult({ answeredAt: localIso(2026, 4, 1) }),
      ],
      3,
      now,
    );

    expect(trend.map((point) => point.date)).toEqual([
      '2026-05-08',
      '2026-05-09',
      '2026-05-10',
    ]);
    expect(trend.map((point) => point.questions)).toEqual([0, 2, 1]);
    expect(trend[1]).toMatchObject({ correct: 1, accuracy: 0.5, averageResponseTimeMs: 2500 });
    expect(trend[2]).toMatchObject({ correct: 1, accuracy: 1, averageResponseTimeMs: 1000 });
    expect(trend[0]).toMatchObject({ questions: 0, accuracy: 0, averageResponseTimeMs: 0 });
  });
});

describe('practice streak', () => {
  it('counts consecutive days including today', () => {
    const streak = calculatePracticeStreak(
      [
        makeSession({ id: 'a', startedAt: localIso(2026, 5, 8) }),
        makeSession({ id: 'b', startedAt: localIso(2026, 5, 9) }),
        makeSession({ id: 'c', startedAt: localIso(2026, 5, 10) }),
        makeSession({ id: 'd', startedAt: localIso(2026, 5, 1) }),
      ],
      new Date(2026, 4, 10, 12),
    );

    expect(streak).toEqual({ current: 3, longest: 3, practicedToday: true });
  });

  it('keeps the streak alive when today has no session yet', () => {
    const streak = calculatePracticeStreak(
      [
        makeSession({ id: 'a', startedAt: localIso(2026, 5, 7) }),
        makeSession({ id: 'b', startedAt: localIso(2026, 5, 8) }),
        makeSession({ id: 'c', startedAt: localIso(2026, 5, 9) }),
      ],
      new Date(2026, 4, 10, 12),
    );

    expect(streak).toEqual({ current: 3, longest: 3, practicedToday: false });
  });

  it('ignores abandoned sessions and resets after a gap', () => {
    const streak = calculatePracticeStreak(
      [
        makeSession({ id: 'a', startedAt: localIso(2026, 5, 1) }),
        makeSession({ id: 'b', startedAt: localIso(2026, 5, 2) }),
        makeSession({ id: 'c', startedAt: localIso(2026, 5, 3) }),
        makeSession({ id: 'd', startedAt: localIso(2026, 5, 9), status: 'abandoned' }),
      ],
      new Date(2026, 4, 10, 12),
    );

    expect(streak.current).toBe(0);
    expect(streak.longest).toBe(3);
  });
});

describe('personal bests', () => {
  it('uses only sessions with enough answers', () => {
    const bests = calculatePersonalBests(
      [
        makeSession({
          id: 'short',
          answeredCount: 2,
          accuracy: 1,
          averageResponseTimeMs: 100,
          longestStreak: 2,
        }),
        makeSession({
          id: 'accurate',
          answeredCount: 5,
          accuracy: 1,
          averageResponseTimeMs: 1200,
          longestStreak: 5,
          completedAt: localIso(2026, 5, 9),
        }),
        makeSession({
          id: 'fast',
          answeredCount: 10,
          accuracy: 0.8,
          averageResponseTimeMs: 500,
          longestStreak: 8,
          completedAt: localIso(2026, 5, 10),
        }),
      ],
      [
        makeResult({ isCorrect: true, responseTimeMs: 350 }),
        makeResult({ isCorrect: false, responseTimeMs: 50 }),
        makeResult({ isCorrect: true, responseTimeMs: 180, noteLetter: 'E', octave: 5 }),
      ],
    );

    expect(bests.bestAccuracy).toMatchObject({ value: 1, answeredCount: 5 });
    expect(bests.fastestAverage).toMatchObject({ value: 500, answeredCount: 10 });
    expect(bests.longestStreak).toMatchObject({ value: 8 });
    expect(bests.fastestAnswer).toMatchObject({
      responseTimeMs: 180,
      letter: 'E',
      octave: 5,
    });
  });

  it('returns nulls without enough data', () => {
    expect(calculatePersonalBests([], [])).toEqual({
      bestAccuracy: null,
      fastestAverage: null,
      longestStreak: null,
      fastestAnswer: null,
    });
  });
});

describe('spaced review', () => {
  it('schedules weak notes sooner than strong notes', () => {
    const now = new Date(2026, 4, 20, 12);
    const results: PracticeQuestionResultRecord[] = [];

    for (let index = 0; index < 5; index += 1) {
      results.push(
        makeResult({
          noteLetter: 'C',
          isCorrect: index === 0,
          answeredAt: localIso(2026, 5, 10),
        }),
      );
      results.push(
        makeResult({
          noteLetter: 'E',
          isCorrect: true,
          answeredAt: localIso(2026, 5, 15),
        }),
      );
      results.push(
        makeResult({
          noteLetter: 'D',
          isCorrect: index !== 4,
          answeredAt: localIso(2026, 5, 10),
        }),
      );
    }

    const due = calculateReviewNotes(results, now);
    expect(due.map((note) => `${note.letter}${note.octave}`)).toEqual(['C4', 'D4']);
    expect(due.find((note) => note.letter === 'E')).toBeUndefined();
  });

  it('limits the number of due notes', () => {
    const results = Array.from({ length: 20 }, (_, index) =>
      makeResult({
        noteLetter: (['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const)[index % 7],
        octave: 3 + Math.floor(index / 7),
        isCorrect: false,
        answeredAt: localIso(2026, 5, 1),
      }),
    );

    expect(calculateReviewNotes(results, new Date(2026, 4, 20), { limit: 4 })).toHaveLength(4);
  });
});

describe('targets from missed questions', () => {
  it('deduplicates clef and staff position', () => {
    const question = (id: string, staffPosition: number) => ({
      id,
      clef: 'treble' as const,
      note: { letter: 'C' as const, octave: 4 },
      staffPosition,
      choices: [],
    });
    const result = (id: string, staffPosition: number): QuestionResult => ({
      question: question(id, staffPosition),
      userAnswer: null,
      isCorrect: false,
      responseTimeMs: 1000,
      answeredAt: localIso(2026, 5, 10),
      timedOut: true,
    });

    expect(targetsFromQuestionResults([result('a', 0), result('b', 0), result('c', 4)])).toEqual([
      { clef: 'treble', staffPosition: 0 },
      { clef: 'treble', staffPosition: 4 },
    ]);
  });
});
