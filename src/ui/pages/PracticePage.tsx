import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ANSWER_MODE_LABELS,
  type ExerciseConfig,
} from '../../domain/exercise';
import {
  CLEF_LABELS,
  formatNote,
  type NoteLetter,
} from '../../domain/notes';
import {
  calculateDailySummary,
  type WeakNoteTarget,
} from '../../domain/progress';
import type { AppSettings } from '../../storage/types';
import type {
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../../storage/types';
import { ConfirmDialog } from '../components/Dialog';
import { ExerciseConfigFields } from '../components/ExerciseConfigFields';
import { ProgressBar } from '../components/ProgressBar';
import { Staff } from '../components/Staff';
import { usePracticeSession } from '../hooks/usePracticeSession';
import { playFeedbackSound } from '../sound';

const LETTERS: readonly NoteLetter[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

interface PracticePageProps {
  settings: AppSettings;
  sessions: readonly PracticeSession[];
  results: readonly PracticeQuestionResultRecord[];
  weakTargets: WeakNoteTarget[] | null;
  theme: 'light' | 'dark';
  onRememberConfig: (config: Pick<ExerciseConfig, 'clefMode' | 'noteRange' | 'questionCount' | 'answerMode'>) => void;
  onSaveSession: (
    session: PracticeSession,
    results: PracticeQuestionResultRecord[],
  ) => Promise<void>;
  onClearWeakTargets: () => void;
  onViewProgress: () => void;
  onSessionActiveChange: (active: boolean) => void;
}

export function PracticePage({
  settings,
  sessions,
  results,
  weakTargets,
  theme,
  onRememberConfig,
  onSaveSession,
  onClearWeakTargets,
  onViewProgress,
  onSessionActiveChange,
}: PracticePageProps) {
  const baseConfig = useMemo<ExerciseConfig>(
    () => ({
      clefMode: settings.defaultClef,
      noteRange: { ...settings.defaultNoteRange },
      questionCount: settings.defaultQuestionCount,
      answerMode: settings.defaultAnswerMode,
    }),
    [settings],
  );

  const [draft, setDraft] = useState<ExerciseConfig>({
    ...baseConfig,
    targets: weakTargets ?? undefined,
  });
  const [startError, setStartError] = useState<string | null>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const answerInputRef = useRef<HTMLInputElement>(null);

  const session = usePracticeSession(onSaveSession);
  const { phase, config, question, feedback, summary, answeredCount } = session;

  useEffect(() => {
    onSessionActiveChange(phase === 'active');
  }, [phase, onSessionActiveChange]);

  useEffect(() => {
    return () => onSessionActiveChange(false);
  }, [onSessionActiveChange]);

  useEffect(() => {
    setDraft({ ...baseConfig, targets: weakTargets ?? undefined });
  }, [baseConfig, weakTargets]);

  useEffect(() => {
    if (phase !== 'active') return;
    answerInputRef.current?.focus();
  }, [phase, question?.id]);

  const daily = useMemo(
    () => calculateDailySummary(sessions, results),
    [sessions, results],
  );

  const isUnlimited = config.questionCount === 'unlimited';
  const total = config.questionCount === 'unlimited' ? null : config.questionCount;
  const isLastQuestion = total !== null && answeredCount >= total;

  const handleAnswer = (letter: NoteLetter | string) => {
    const result = session.submitAnswer(letter);
    if (result) playFeedbackSound(result.isCorrect, settings.soundEnabled);
  };

  useEffect(() => {
    if (phase !== 'active' || confirmQuit) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.key === 'Enter') {
        if (feedback) {
          event.preventDefault();
          session.next();
        }
        return;
      }
      if (feedback) return;
      if (/^[a-gA-G]$/.test(event.key)) {
        event.preventDefault();
        handleAnswer(event.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // handleAnswer is intentionally recreated with the current question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, feedback, confirmQuit, session.submitAnswer, session.next]);

  const updateDraft = (patch: Partial<ExerciseConfig>) => {
    setDraft((previous) => ({ ...previous, ...patch, targets: undefined }));
    setStartError(null);
  };

  const handleStart = () => {
    const configToStart: ExerciseConfig = {
      clefMode: draft.clefMode,
      noteRange: { ...draft.noteRange },
      questionCount: draft.questionCount,
      answerMode: draft.answerMode,
      targets: draft.targets,
    };
    try {
      session.start(configToStart);
      onRememberConfig({
        clefMode: configToStart.clefMode,
        noteRange: configToStart.noteRange,
        questionCount: configToStart.questionCount,
        answerMode: configToStart.answerMode,
      });
      if (weakTargets) onClearWeakTargets();
    } catch {
      setStartError('The selected range does not contain any notes.');
    }
  };

  const handleBackToSetup = () => {
    setDraft({ ...session.config, targets: undefined });
    session.discard();
    onClearWeakTargets();
  };

  const handlePracticeAgain = () => {
    session.start(session.config);
  };

  const handleQuit = () => {
    if (answeredCount === 0) {
      handleBackToSetup();
      return;
    }
    setConfirmQuit(true);
  };

  if (phase === 'active' && question) {
    const answerButtonClass = (letter: NoteLetter) => {
      if (!feedback) return 'answer-button';
      if (letter === question.note.letter) return 'answer-button is-correct';
      if (letter === feedback.userAnswer) return 'answer-button is-wrong';
      return 'answer-button is-dimmed';
    };

    return (
      <section className="page practice-page">
        <div className="session-bar">
          <div className="session-meta">
            <span className="session-count">
              {isUnlimited
                ? `${answeredCount} answered`
                : `${Math.min(answeredCount, total ?? 0)} / ${total} answered`}
            </span>
            <span className="session-clef">{CLEF_LABELS[question.clef]}</span>
          </div>
          <div className="session-actions">
            {isUnlimited && answeredCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => void session.finish()}
              >
                Finish
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-small" onClick={handleQuit}>
              Quit
            </button>
          </div>
        </div>

        {total !== null ? (
          <ProgressBar
            value={answeredCount}
            max={total}
            label={`Session progress: ${answeredCount} of ${total}`}
          />
        ) : (
          <ProgressBar
            value={answeredCount}
            max={Math.max(answeredCount, 1)}
            label={`Session progress: ${answeredCount} answered`}
          />
        )}

        <div className="staff-card">
          <Staff clef={question.clef} note={question.note} theme={theme} />
        </div>

        <div className="answer-area">
          <h2 className="question-heading">
            Which note is this?
            <span className="keyboard-hint">A–G</span>
          </h2>

          {config.answerMode === 'multiple-choice' ? (
            <div className="answer-grid" role="group" aria-label="Answer choices">
              {LETTERS.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  className={answerButtonClass(letter)}
                  onClick={() => handleAnswer(letter)}
                  disabled={feedback !== null}
                  aria-label={`Answer ${letter}`}
                >
                  {letter}
                </button>
              ))}
            </div>
          ) : (
            <div className="keyboard-answer">
              <label className="sr-only" htmlFor="note-letter-input">
                Note letter, A to G
              </label>
              <input
                id="note-letter-input"
                ref={answerInputRef}
                className="letter-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={1}
                placeholder="A–G"
                disabled={feedback !== null}
                onChange={(event) => {
                  const value = event.target.value;
                  event.target.value = '';
                  const letter = value.trim().toUpperCase();
                  if (letter.length === 1) handleAnswer(letter);
                }}
              />
              <div className="answer-grid answer-grid-compact" role="group" aria-label="Answer choices">
                {LETTERS.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    className={answerButtonClass(letter)}
                    onClick={() => handleAnswer(letter)}
                    disabled={feedback !== null}
                    aria-label={`Answer ${letter}`}
                  >
                    {letter}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="feedback-slot" aria-live="polite" aria-atomic="true">
          {feedback && question && (
            <div
              className={`feedback ${feedback.isCorrect ? 'is-correct' : 'is-wrong'}`}
            >
              <strong>{feedback.isCorrect ? '✓ Correct' : '✗ Not quite'}</strong>
              <span>
                {feedback.isCorrect
                  ? `That is ${feedback.question.note.letter}.`
                  : `Correct answer: ${formatNote(feedback.question.note)}.`}
              </span>
            </div>
          )}
        </div>

        {feedback && (
          <div className="next-row">
            <button
              type="button"
              className="btn btn-primary btn-large"
              onClick={() => session.next()}
              autoFocus
            >
              {isLastQuestion ? 'See summary' : 'Next question'}
            </button>
          </div>
        )}

        <ConfirmDialog
          open={confirmQuit}
          title="Quit this session?"
          message="Progress in this session will be discarded. Completed sessions already saved are kept."
          confirmLabel="Quit session"
          danger
          onCancel={() => setConfirmQuit(false)}
          onConfirm={() => {
            setConfirmQuit(false);
            handleBackToSetup();
          }}
        />
      </section>
    );
  }

  if (phase === 'summary' && summary) {
    const missed = session.results.filter((result) => !result.isCorrect);
    return (
      <section className="page practice-page">
        <div className="summary-card">
          <p className="eyebrow">Session complete</p>
          <p className="summary-accuracy">
            {Math.round(summary.accuracy * 100)}
            <span>%</span>
          </p>
          <p className="summary-caption">accuracy over {summary.answeredCount} questions</p>

          {session.saveError && (
            <p className="alert alert-error" role="alert">
              {session.saveError}
            </p>
          )}

          <dl className="stat-grid">
            <div>
              <dt>Correct</dt>
              <dd>
                {summary.correctCount} / {summary.answeredCount}
              </dd>
            </div>
            <div>
              <dt>Avg. response</dt>
              <dd>{formatMs(summary.averageResponseTimeMs)}</dd>
            </div>
            <div>
              <dt>Longest streak</dt>
              <dd>{summary.longestStreak}</dd>
            </div>
            <div>
              <dt>Mode</dt>
              <dd>{ANSWER_MODE_LABELS[config.answerMode]}</dd>
            </div>
          </dl>

          {missed.length > 0 && (
            <details className="review">
              <summary>Review {missed.length} missed question{missed.length === 1 ? '' : 's'}</summary>
              <ul className="review-list">
                {missed.map((result) => (
                  <li key={result.question.id}>
                    <span className="review-note">{formatNote(result.question.note)}</span>
                    <span className="review-meta">
                      {CLEF_LABELS[result.question.clef]} · you answered{' '}
                      {result.userAnswer}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div className="summary-actions">
            <button type="button" className="btn btn-primary" onClick={handlePracticeAgain}>
              Practice again
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleBackToSetup}>
              Back to setup
            </button>
            <button type="button" className="btn btn-ghost" onClick={onViewProgress}>
              View progress
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page practice-page">
      <header className="page-heading">
        <h1>Practice</h1>
        <p>Identify the note on the staff without counting lines.</p>
      </header>

      <div className="daily-card">
        <div>
          <p className="eyebrow">Today</p>
          <p className="daily-value">
            {daily.questions === 0
              ? 'No practice yet'
              : `${daily.questions} question${daily.questions === 1 ? '' : 's'} · ${Math.round(
                  daily.accuracy * 100,
                )}% correct`}
          </p>
        </div>
        <span className="daily-sessions">
          {daily.sessions} session{daily.sessions === 1 ? '' : 's'}
        </span>
      </div>

      <div className="card config-card">
        <div className="card-heading">
          <h2>Set up your session</h2>
          <p>Untimed practice. Change anything below before you start.</p>
        </div>

        {weakTargets && weakTargets.length > 0 && (
          <div className="weak-banner">
            <div>
              <strong>Weak-note focus active</strong>
              <p>{weakTargets.length} targeted note{weakTargets.length === 1 ? '' : 's'} from your history.</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => {
                onClearWeakTargets();
                setDraft((previous) => ({ ...previous, targets: undefined }));
              }}
            >
              Clear
            </button>
          </div>
        )}

        <ExerciseConfigFields value={draft} onChange={updateDraft} idPrefix="practice" />

        {startError && (
          <p className="alert alert-error" role="alert">
            {startError}
          </p>
        )}

        <button type="button" className="btn btn-primary btn-large btn-block" onClick={handleStart}>
          Start practice
        </button>
        <p className="field-hint centered">
          Press A–G to answer, Enter for the next question.
        </p>
      </div>
    </section>
  );
}

function formatMs(value: number): string {
  if (value < 1000) return `${Math.round(value)} ms`;
  return `${(value / 1000).toFixed(1)} s`;
}
