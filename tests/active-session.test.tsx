import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_EXERCISE_CONFIG,
  createQuestionGenerator,
  type QuestionResult,
} from '../src/domain/exercise';
import {
  clearActiveSession,
  getActiveSession,
  resetAllData,
  saveActiveSession,
} from '../src/storage/repository';
import type { ActiveSessionSnapshot } from '../src/storage/types';
import { usePracticeSession } from '../src/ui/hooks/usePracticeSession';

const question = createQuestionGenerator(DEFAULT_EXERCISE_CONFIG).next();
const answered: QuestionResult = {
  question,
  userAnswer: question.note,
  isCorrect: true,
  responseTimeMs: 1200,
  answeredAt: '2026-05-10T08:00:10.000Z',
  timedOut: false,
};

function makeSnapshot(
  overrides: Partial<ActiveSessionSnapshot> = {},
): ActiveSessionSnapshot {
  return {
    id: 'active',
    sessionId: 'session-in-progress',
    startedAt: '2026-05-10T08:00:00.000Z',
    savedAt: '2026-05-10T08:00:20.000Z',
    config: DEFAULT_EXERCISE_CONFIG,
    results: [answered],
    question,
    feedback: answered,
    ...overrides,
  };
}

beforeEach(async () => {
  await resetAllData();
});

describe('active session storage', () => {
  it('saves, loads and clears the in-progress snapshot', async () => {
    await saveActiveSession(makeSnapshot());

    const loaded = await getActiveSession();
    expect(loaded).not.toBeNull();
    expect(loaded?.sessionId).toBe('session-in-progress');
    expect(loaded?.results).toHaveLength(1);
    expect(loaded?.question?.id).toBe(question.id);

    await clearActiveSession();
    expect(await getActiveSession()).toBeNull();
  });

  it('ignores corrupt snapshots and clears them on reset', async () => {
    await saveActiveSession(makeSnapshot());
    await saveActiveSession({
      ...makeSnapshot(),
      config: { ...DEFAULT_EXERCISE_CONFIG, noteRange: { min: 9, max: 2 } },
    } as ActiveSessionSnapshot);
    expect(await getActiveSession()).toBeNull();

    await saveActiveSession(makeSnapshot());
    await resetAllData();
    expect(await getActiveSession()).toBeNull();
  });
});

describe('resuming a session', () => {
  it('restores the answered question and continues to a fresh one', () => {
    const { result } = renderHook(() => usePracticeSession(async () => undefined));

    act(() => result.current.resume(makeSnapshot()));

    expect(result.current.phase).toBe('active');
    expect(result.current.answeredCount).toBe(1);
    expect(result.current.question?.id).toBe(question.id);
    expect(result.current.feedback?.question.id).toBe(question.id);
    expect(result.current.config).toEqual(DEFAULT_EXERCISE_CONFIG);

    act(() => result.current.next());
    expect(result.current.phase).toBe('active');
    expect(result.current.feedback).toBeNull();
    expect(result.current.question).not.toBeNull();
  });

  it('restores an unanswered question ready for input', () => {
    const { result } = renderHook(() => usePracticeSession(async () => undefined));

    act(() =>
      result.current.resume(
        makeSnapshot({ results: [], feedback: null, question }),
      ),
    );

    expect(result.current.answeredCount).toBe(0);
    expect(result.current.feedback).toBeNull();
    expect(result.current.question?.id).toBe(question.id);

    act(() => {
      result.current.submitAnswer(question.note);
    });
    expect(result.current.feedback?.isCorrect).toBe(true);
  });
});
