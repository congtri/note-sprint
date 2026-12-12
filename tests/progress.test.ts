import { describe, expect, it } from 'vitest';
import {
  calculateDailySummary,
  calculateNoteAccuracy,
  calculateOverallStats,
  findWeakNotes,
  weakNoteTargets,
} from '../src/domain/progress';
import type {
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../src/storage/types';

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
    isCorrect: true,
    responseTimeMs: 1000,
    answeredAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeSession(overrides: Partial<PracticeSession> = {}): PracticeSession {
  return {
    id: 'session-1',
    startedAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    clefMode: 'treble',
    noteRange: { min: 0, max: 8 },
    questionCount: 20,
    answerMode: 'multiple-choice',
    timeLimitSec: 0,
    correctCount: 1,
    answeredCount: 1,
    accuracy: 1,
    averageResponseTimeMs: 1000,
    longestStreak: 1,
    status: 'completed',
    ...overrides,
  };
}

describe('overall statistics', () => {
  it('aggregates sessions and results', () => {
    const stats = calculateOverallStats(
      [makeSession(), makeSession({ id: 'session-2' })],
      [
        makeResult({ isCorrect: true, responseTimeMs: 1000 }),
        makeResult({ isCorrect: false, responseTimeMs: 3000 }),
      ],
    );

    expect(stats.totalSessions).toBe(2);
    expect(stats.totalQuestions).toBe(2);
    expect(stats.totalCorrect).toBe(1);
    expect(stats.accuracy).toBe(0.5);
    expect(stats.averageResponseTimeMs).toBe(2000);
  });

  it('returns zeroes when there is no history', () => {
    expect(calculateOverallStats([], [])).toEqual({
      totalSessions: 0,
      totalQuestions: 0,
      totalCorrect: 0,
      accuracy: 0,
      averageResponseTimeMs: 0,
    });
  });
});

describe('accuracy by note', () => {
  it('groups by clef, letter and octave', () => {
    const notes = calculateNoteAccuracy([
      makeResult({ noteLetter: 'C', octave: 4, isCorrect: true }),
      makeResult({ noteLetter: 'C', octave: 4, isCorrect: false }),
      makeResult({ noteLetter: 'E', octave: 5, isCorrect: true }),
      makeResult({ clef: 'bass', noteLetter: 'G', octave: 2, isCorrect: false }),
    ]);

    expect(notes).toHaveLength(3);
    const c4 = notes.find((note) => note.letter === 'C' && note.octave === 4);
    expect(c4).toMatchObject({ attempts: 2, correct: 1, accuracy: 0.5 });
  });

  it('keeps sharps and flats separate from the natural note', () => {
    const notes = calculateNoteAccuracy([
      makeResult({ noteLetter: 'C', octave: 4, isCorrect: true }),
      makeResult({ noteLetter: 'C', octave: 4, accidental: '#', isCorrect: false }),
      makeResult({ noteLetter: 'D', octave: 4, accidental: 'b', isCorrect: true }),
    ]);

    expect(notes).toHaveLength(3);
    expect(notes.find((note) => note.letter === 'C' && !note.accidental)).toMatchObject({
      accuracy: 1,
    });
    expect(notes.find((note) => note.letter === 'C' && note.accidental === '#')).toMatchObject({
      accuracy: 0,
    });
    expect(notes.find((note) => note.accidental === 'b')).toMatchObject({ accuracy: 1 });
  });
});

describe('weak notes', () => {
  it('requires the minimum sample count before flagging a note', () => {
    const results: PracticeQuestionResultRecord[] = [];
    for (let index = 0; index < 6; index += 1) {
      results.push(
        makeResult({
          noteLetter: 'C',
          octave: 4,
          isCorrect: index === 0,
        }),
      );
    }
    for (let index = 0; index < 4; index += 1) {
      results.push(
        makeResult({
          noteLetter: 'D',
          octave: 4,
          isCorrect: false,
        }),
      );
    }

    const weak = findWeakNotes(results);
    expect(weak.map((note) => `${note.letter}${note.octave}`)).toEqual(['C4']);
  });

  it('does not flag notes with good accuracy', () => {
    const results = Array.from({ length: 10 }, () => makeResult({ isCorrect: true }));
    expect(findWeakNotes(results)).toEqual([]);
  });

  it('converts weak-note stats into staff targets', () => {
    const targets = weakNoteTargets([
      {
        clef: 'bass',
        letter: 'A',
        octave: 2,
        attempts: 6,
        correct: 2,
        accuracy: 0.33,
        averageResponseTimeMs: 1500,
      },
    ]);
    expect(targets).toEqual([{ clef: 'bass', staffPosition: 1 }]);
  });

  it('preserves accidentals when building practice targets', () => {
    const targets = weakNoteTargets([
      {
        clef: 'treble',
        letter: 'C',
        octave: 4,
        accidental: '#',
        attempts: 6,
        correct: 2,
        accuracy: 0.33,
        averageResponseTimeMs: 1500,
      },
    ]);
    expect(targets).toEqual([{ clef: 'treble', staffPosition: -2, accidental: '#' }]);
  });
});

describe('daily summary', () => {
  it('counts only sessions and answers from today', () => {
    const now = new Date('2026-05-10T12:00:00.000Z');
    const yesterday = new Date('2026-05-08T12:00:00.000Z').toISOString();
    const today = new Date('2026-05-10T08:00:00.000Z').toISOString();

    const summary = calculateDailySummary(
      [makeSession({ id: 'a', startedAt: today }), makeSession({ id: 'b', startedAt: yesterday })],
      [
        makeResult({ answeredAt: today, isCorrect: true }),
        makeResult({ answeredAt: yesterday, isCorrect: false }),
      ],
      now,
    );

    expect(summary).toEqual({ sessions: 1, questions: 1, correct: 1, accuracy: 1 });
  });
});
