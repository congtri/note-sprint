import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_EXERCISE_CONFIG,
  type ExerciseConfig,
} from '../src/domain/exercise';
import type {
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../src/storage/types';
import { usePracticeSession } from '../src/ui/hooks/usePracticeSession';

function timedConfig(timeLimitSec: ExerciseConfig['timeLimitSec']): ExerciseConfig {
  return {
    ...DEFAULT_EXERCISE_CONFIG,
    clefMode: 'treble',
    noteRange: { min: 0, max: 8 },
    questionCount: 10,
    timeLimitSec,
  };
}

describe('timed practice', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts an unanswered question as wrong when the time limit expires', () => {
    const { result } = renderHook(() => usePracticeSession(async () => undefined));

    act(() => result.current.start(timedConfig(5)));
    expect(result.current.timeRemainingMs).toBe(5000);

    act(() => {
      vi.advanceTimersByTime(5100);
    });

    expect(result.current.answeredCount).toBe(1);
    expect(result.current.feedback?.timedOut).toBe(true);
    expect(result.current.feedback?.isCorrect).toBe(false);
    expect(result.current.feedback?.userAnswer).toBeNull();
    expect(result.current.feedback?.responseTimeMs).toBe(5000);
    expect(result.current.timeRemainingMs).toBeNull();
  });

  it('does not time out after the question is answered', () => {
    const { result } = renderHook(() => usePracticeSession(async () => undefined));

    act(() => result.current.start(timedConfig(5)));
    act(() => {
      result.current.submitAnswer({ letter: 'C', octave: 4 });
    });

    act(() => {
      vi.advanceTimersByTime(10000);
    });

    expect(result.current.answeredCount).toBe(1);
    expect(result.current.feedback?.timedOut).toBe(false);
  });

  it('restarts the countdown for the next question', () => {
    const { result } = renderHook(() => usePracticeSession(async () => undefined));

    act(() => result.current.start(timedConfig(5)));
    act(() => {
      vi.advanceTimersByTime(5100);
    });
    act(() => result.current.next());

    expect(result.current.answeredCount).toBe(1);
    expect(result.current.feedback).toBeNull();
    expect(result.current.timeRemainingMs).toBe(5000);
  });

  it('stays untimed when the limit is off', () => {
    const { result } = renderHook(() => usePracticeSession(async () => undefined));

    act(() => result.current.start(timedConfig(0)));
    expect(result.current.timeRemainingMs).toBeNull();

    act(() => {
      vi.advanceTimersByTime(60000);
    });

    expect(result.current.answeredCount).toBe(0);
    expect(result.current.feedback).toBeNull();
  });
});

describe('time attack', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('finishes automatically when the sprint time runs out', async () => {
    const onSave = vi.fn(
      async (_session: PracticeSession, _results: PracticeQuestionResultRecord[]) =>
        undefined,
    );
    const { result } = renderHook(() => usePracticeSession(onSave));

    act(() =>
      result.current.start({
        ...DEFAULT_EXERCISE_CONFIG,
        questionCount: 'unlimited',
        sessionMode: 'time-attack',
        sessionDurationSec: 30,
      }),
    );

    expect(result.current.timeAttackRemainingMs).toBe(30000);
    expect(result.current.timeRemainingMs).toBeNull();

    act(() => {
      result.current.submitAnswer(result.current.question!.note);
    });
    act(() => result.current.next());

    act(() => {
      vi.advanceTimersByTime(30500);
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.phase).toBe('summary');
    expect(result.current.summary?.answeredCount).toBe(1);
    expect(onSave).toHaveBeenCalledTimes(1);
    const [session, results] = onSave.mock.calls[0]!;
    expect(session).toMatchObject({
      sessionMode: 'time-attack',
      sessionDurationSec: 30,
      answeredCount: 1,
    });
    expect(results).toHaveLength(1);
  });

  it('does not stop at the configured question count', () => {
    const { result } = renderHook(() => usePracticeSession(async () => undefined));

    act(() =>
      result.current.start({
        ...DEFAULT_EXERCISE_CONFIG,
        questionCount: 10,
        sessionMode: 'time-attack',
        sessionDurationSec: 60,
      }),
    );

    act(() => {
      result.current.submitAnswer(result.current.question!.note);
    });
    act(() => result.current.next());

    expect(result.current.phase).toBe('active');
    expect(result.current.answeredCount).toBe(1);
    expect(result.current.timeAttackRemainingMs).not.toBeNull();
  });
});
