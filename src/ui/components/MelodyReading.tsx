import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  buildSequenceChoiceNotes,
  createNoteSequence,
  type ExerciseConfig,
  type NoteSequence,
} from '../../domain/exercise';
import { notesEqual, transposeNote, type Clef, type Note } from '../../domain/notes';
import { useI18n } from '../../i18n/I18nContext';
import type { NoteNaming, NoteSound } from '../../storage/types';
import { keySignatureLabel, noteLabel } from '../noteLabels';
import { playFeedbackSound, playPianoNote } from '../sound';
import { ConfirmDialog } from './Dialog';
import { ProgressBar } from './ProgressBar';
import { SequenceStaff } from './SequenceStaff';

interface MelodyReadingProps {
  config: ExerciseConfig;
  noteNaming: NoteNaming;
  noteSound: NoteSound;
  soundEnabled: boolean;
  theme: 'light' | 'dark';
  mobileNav: boolean;
  onRunningChange?: (running: boolean) => void;
  onQuit: () => void;
}

interface CheckedNote {
  expected: Note;
  actual: Note | null;
  correct: boolean;
}

interface MelodyResult {
  clef: Clef;
  checked: CheckedNote[];
  allCorrect: boolean;
  timedOut: boolean;
}

const SEQUENCE_LENGTH = 3;

/**
 * Full-page melody reading session. Each round shows three notes on one staff;
 * the learner writes them in order and gets per-note feedback.
 */
export function MelodyReading({
  config,
  noteNaming,
  noteSound,
  soundEnabled,
  theme,
  mobileNav,
  onRunningChange,
  onQuit,
}: MelodyReadingProps) {
  const { t, tp } = useI18n();
  const isTimeAttack = config.sessionMode === 'time-attack';
  const total =
    isTimeAttack || config.questionCount === 'unlimited' ? null : config.questionCount;

  const [sequence, setSequence] = useState<NoteSequence>(() =>
    createNoteSequence(config, SEQUENCE_LENGTH),
  );
  const [selection, setSelection] = useState<Note[]>([]);
  const [checked, setChecked] = useState<CheckedNote[] | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [results, setResults] = useState<MelodyResult[]>([]);
  const [phase, setPhase] = useState<'active' | 'summary'>('active');
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [timeRemainingMs, setTimeRemainingMs] = useState<number | null>(
    !isTimeAttack && config.timeLimitSec > 0 ? config.timeLimitSec * 1000 : null,
  );
  const [timeAttackRemainingMs, setTimeAttackRemainingMs] = useState<number | null>(
    isTimeAttack ? config.sessionDurationSec * 1000 : null,
  );

  const playbackTimersRef = useRef<number[]>([]);
  const timeAttackDeadlineRef = useRef<number | null>(
    isTimeAttack ? Date.now() + config.sessionDurationSec * 1000 : null,
  );
  const sequenceShownAtRef = useRef(Date.now());
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  const availableNotes = useMemo(
    () => buildSequenceChoiceNotes(config, sequence.clef, sequence.notes),
    [config, sequence.clef, sequence.notes],
  );

  const clearPlaybackTimers = useCallback(() => {
    for (const timer of playbackTimersRef.current) window.clearTimeout(timer);
    playbackTimersRef.current = [];
  }, []);

  useEffect(() => () => clearPlaybackTimers(), [clearPlaybackTimers]);

  useEffect(() => {
    onRunningChange?.(phase === 'active');
  }, [onRunningChange, phase]);

  useEffect(() => {
    return () => onRunningChange?.(false);
  }, [onRunningChange]);

  useEffect(() => {
    if (phase !== 'active' || !checked) return;
    nextButtonRef.current?.focus();
  }, [phase, checked]);

  useEffect(() => {
    if (phase !== 'active' || checked) return;
    if (selection.length === sequence.notes.length) {
      nextButtonRef.current?.focus();
    }
  }, [phase, checked, selection.length, sequence.notes.length]);

  const finish = useCallback(() => {
    clearPlaybackTimers();
    setTimeRemainingMs(null);
    setTimeAttackRemainingMs(null);
    setPhase('summary');
  }, [clearPlaybackTimers]);

  const showSequence = useCallback(() => {
    clearPlaybackTimers();
    setSequence(createNoteSequence(config, SEQUENCE_LENGTH));
    setSelection([]);
    setChecked(null);
    setTimedOut(false);
    setTimeRemainingMs(
      !isTimeAttack && config.timeLimitSec > 0 ? config.timeLimitSec * 1000 : null,
    );
    sequenceShownAtRef.current = Date.now();
  }, [clearPlaybackTimers, config, isTimeAttack]);

  const handlePick = (note: Note) => {
    if (phase !== 'active' || checked) return;
    setSelection((previous) =>
      previous.length >= sequence.notes.length ? previous : [...previous, note],
    );
  };

  const handleUndo = () => {
    if (checked) return;
    setSelection((previous) => previous.slice(0, -1));
  };

  const handleRemoveAt = (index: number) => {
    if (checked) return;
    setSelection((previous) => previous.filter((_, noteIndex) => noteIndex !== index));
  };

  const handleClear = () => {
    if (checked) return;
    setSelection([]);
  };

  const handleCheck = useCallback(() => {
    if (phase !== 'active' || checked) return;
    const nextChecked = sequence.notes.map((expected, noteIndex) => {
      const actual = selection[noteIndex] ?? null;
      return {
        expected,
        actual,
        correct: actual !== null && notesEqual(expected, actual),
      };
    });
    const allCorrect = nextChecked.every((note) => note.correct);
    setChecked(nextChecked);
    setTimedOut(false);
    setTimeRemainingMs(null);
    setResults((previous) => [
      ...previous,
      { clef: sequence.clef, checked: nextChecked, allCorrect, timedOut: false },
    ]);
    if (soundEnabled) playFeedbackSound(allCorrect, true);
  }, [checked, phase, selection, sequence, soundEnabled]);

  const handleTimeout = useCallback(() => {
    if (phase !== 'active' || checked) return;
    const nextChecked = sequence.notes.map((expected) => ({
      expected,
      actual: null,
      correct: false,
    }));
    setChecked(nextChecked);
    setTimedOut(true);
    setTimeRemainingMs(null);
    setResults((previous) => [
      ...previous,
      { clef: sequence.clef, checked: nextChecked, allCorrect: false, timedOut: true },
    ]);
    if (soundEnabled) playFeedbackSound(false, true);
  }, [checked, phase, sequence, soundEnabled]);

  useEffect(() => {
    if (phase !== 'active' || checked || isTimeAttack || config.timeLimitSec <= 0) {
      if (phase !== 'active' || checked) setTimeRemainingMs(null);
      return;
    }
    const deadline = sequenceShownAtRef.current + config.timeLimitSec * 1000;
    const update = () => {
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        setTimeRemainingMs(0);
        handleTimeout();
        return;
      }
      setTimeRemainingMs(remaining);
    };
    update();
    const interval = window.setInterval(update, 100);
    return () => window.clearInterval(interval);
  }, [phase, checked, isTimeAttack, config.timeLimitSec, sequence, handleTimeout]);

  useEffect(() => {
    if (phase !== 'active' || !isTimeAttack) return;
    if (timeAttackDeadlineRef.current === null) {
      timeAttackDeadlineRef.current = Date.now() + config.sessionDurationSec * 1000;
    }
    const update = () => {
      const remaining = (timeAttackDeadlineRef.current ?? 0) - Date.now();
      if (remaining <= 0) {
        setTimeAttackRemainingMs(0);
        finish();
        return;
      }
      setTimeAttackRemainingMs(remaining);
    };
    update();
    const interval = window.setInterval(update, 100);
    return () => window.clearInterval(interval);
  }, [phase, isTimeAttack, config.sessionDurationSec, finish]);

  const handlePlay = () => {
    clearPlaybackTimers();
    sequence.notes.forEach((note, noteIndex) => {
      const timer = window.setTimeout(() => {
        playPianoNote(transposeNote(note, config.transposition), noteSound);
      }, noteIndex * 620);
      playbackTimersRef.current.push(timer);
    });
  };

  const handleNext = () => {
    if (!checked) return;
    if (!isTimeAttack && total !== null && results.length >= total) {
      finish();
      return;
    }
    showSequence();
  };

  const handleQuit = () => {
    if (results.length === 0) {
      onQuit();
      return;
    }
    setConfirmQuit(true);
  };

  const handlePracticeAgain = () => {
    clearPlaybackTimers();
    setResults([]);
    setTimedOut(false);
    setConfirmQuit(false);
    setTimeAttackRemainingMs(
      isTimeAttack ? config.sessionDurationSec * 1000 : null,
    );
    timeAttackDeadlineRef.current = null;
    showSequence();
    setPhase('active');
  };

  if (phase === 'summary') {
    const answeredCount = results.length;
    const perfectCount = results.filter((result) => result.allCorrect).length;
    const noteTotal = results.reduce((sum, result) => sum + result.checked.length, 0);
    const noteCorrect = results.reduce(
      (sum, result) => sum + result.checked.filter((note) => note.correct).length,
      0,
    );
    const accuracy = answeredCount === 0 ? 0 : perfectCount / answeredCount;
    const missed = results.filter((result) => !result.allCorrect);

    return (
      <section className="page practice-page melody-page">
        <div className="summary-card">
          <p className="eyebrow">{t('summary.complete')}</p>
          <p className="summary-accuracy">
            {Math.round(accuracy * 100)}
            <span>%</span>
          </p>
          <p className="summary-caption">
            {tp('melody.summaryCaption', answeredCount)}
          </p>

          <dl className="stat-grid">
            <div>
              <dt>{t('melody.summarySequences')}</dt>
              <dd>{answeredCount}</dd>
            </div>
            <div>
              <dt>{t('melody.summaryPerfect')}</dt>
              <dd>
                {perfectCount} / {answeredCount}
              </dd>
            </div>
            <div>
              <dt>{t('melody.summaryNotes')}</dt>
              <dd>
                {noteCorrect} / {noteTotal}
              </dd>
            </div>
            {config.keySignature !== 'C' && (
              <div>
                <dt>{t('summary.key')}</dt>
                <dd>{keySignatureLabel(config.keySignature, t)}</dd>
              </div>
            )}
          </dl>

          {missed.length > 0 && (
            <details className="review">
              <summary>{tp('melody.review', missed.length)}</summary>
              <ul className="review-list">
                {missed.map((result, index) => (
                  <li key={`${result.checked[0]?.expected.letter ?? 'melody'}-${index}`}>
                    <span className="review-note">
                      {result.checked
                        .map((note) => noteLabel(note.expected, noteNaming))
                        .join(' · ')}
                    </span>
                    <span className="review-meta">
                      {result.timedOut
                        ? t('melody.timedOutDetail')
                        : t('melody.sequenceAnswer', {
                            notes: result.checked
                              .map((note) =>
                                note.actual
                                  ? noteLabel(note.actual, noteNaming)
                                  : t('melody.noAnswer'),
                              )
                              .join(' · '),
                          })}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div className="summary-actions">
            <button type="button" className="btn btn-primary" onClick={handlePracticeAgain}>
              {t('summary.practiceAgain')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onQuit}>
              {t('summary.backToSetup')}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const answeredCount = results.length;
  const allCorrect = checked !== null && checked.every((note) => note.correct);
  const isLast = !isTimeAttack && total !== null && answeredCount >= total;
  const secondsLeft = Math.max(0, Math.ceil(timeRemainingMs ?? 0));
  const attackSecondsLeft = Math.max(0, Math.ceil(timeAttackRemainingMs ?? 0));
  const attackTotalMs = config.sessionDurationSec * 1000;
  const attackRemaining = timeAttackRemainingMs ?? attackTotalMs;
  const attackPercent = Math.max(
    0,
    Math.min(100, ((attackTotalMs - attackRemaining) / attackTotalMs) * 100),
  );
  const progressBar = isTimeAttack ? (
    <ProgressBar
      value={attackTotalMs - attackRemaining}
      max={attackTotalMs}
      label={t('melody.timeAttackRemainingLabel', { seconds: attackSecondsLeft })}
    />
  ) : total !== null ? (
    <ProgressBar
      value={answeredCount}
      max={total}
      label={t('melody.progressLabel', { answered: answeredCount, total })}
    />
  ) : (
    <ProgressBar
      value={answeredCount}
      max={Math.max(answeredCount, 1)}
      label={t('melody.progressLabelUnlimited', { answered: answeredCount })}
    />
  );
  const sessionHeaderTarget =
    typeof document === 'undefined'
      ? null
      : document.getElementById('practice-session-header');

  return (
    <section className="page practice-page melody-page">
      <div className="session-bar glass-secondary">
        <div className="session-meta">
          <span className="session-count">
            {isTimeAttack
              ? t('melody.timeAttackProgress', {
                  answered: answeredCount,
                  seconds: config.sessionDurationSec,
                })
              : total !== null
                ? t('melody.answeredProgress', {
                    answered: Math.min(answeredCount, total),
                    total,
                  })
                : t('melody.answeredUnlimited', { answered: answeredCount })}
          </span>
          <span className="session-clef">
            {sequence.clef === 'treble' ? t('clef.label.treble') : t('clef.label.bass')}
          </span>
        </div>
        <div className="session-actions">
          <button type="button" className="btn btn-ghost btn-small" onClick={handleQuit}>
            {t('session.quit')}
          </button>
        </div>
      </div>

      {mobileNav &&
        sessionHeaderTarget &&
        createPortal(
          <div className="practice-session-header-content">
            <div className="practice-session-progress">{progressBar}</div>
            <span className="practice-session-count">
              {isTimeAttack || total === null
                ? String(answeredCount)
                : `${Math.min(answeredCount, total)} / ${total}`}
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={handleQuit}
            >
              {t('session.quit')}
            </button>
          </div>,
          sessionHeaderTarget,
        )}

      {progressBar}

      {isTimeAttack && timeAttackRemainingMs !== null ? (
        <div
          className={`answer-timer ${timeAttackRemainingMs <= 10000 ? 'is-urgent' : ''}`}
          role="timer"
          aria-label={t('melody.timeAttackRemainingLabel', { seconds: attackSecondsLeft })}
        >
          <span className="answer-timer-label">
            <span aria-hidden="true">⏱ </span>
            {t('melody.timeAttackRemaining', { seconds: attackSecondsLeft })}
          </span>
          <div className="answer-timer-track" aria-hidden="true">
            <div className="answer-timer-fill" style={{ width: `${attackPercent}%` }} />
          </div>
        </div>
      ) : (
        config.timeLimitSec > 0 &&
        timeRemainingMs !== null && (
          <div
            className={`answer-timer ${timeRemainingMs <= 3000 ? 'is-urgent' : ''}`}
            role="timer"
            aria-label={t('melody.timeRemainingLabel', { seconds: secondsLeft })}
          >
            <span className="answer-timer-label">
              <span aria-hidden="true">⏱ </span>
              {t('melody.timeRemaining', { seconds: secondsLeft })}
            </span>
            <div className="answer-timer-track" aria-hidden="true">
              <div
                className="answer-timer-fill"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(
                      100,
                      ((timeRemainingMs ?? 0) / (config.timeLimitSec * 1000)) * 100,
                    ),
                  )}%`,
                }}
              />
            </div>
          </div>
        )
      )}

      <div className="staff-card melody-staff-card">
        <SequenceStaff
          clef={sequence.clef}
          notes={sequence.notes}
          theme={theme}
          keySignature={config.keySignature}
        />
        <p className="field-hint centered">{t('melody.instructions')}</p>
      </div>

      {config.keySignature !== 'C' && (
        <p className="pitch-hint">
          {t('melody.keyHint', {
            key: keySignatureLabel(config.keySignature, t),
          })}
        </p>
      )}

      <div className="melody-answer-area">
        <h2 className="question-heading">{t('melody.title')}</h2>

        <div className="melody-selection">
          <div className="melody-selection-head">
            <span className="melody-selection-label">{t('melody.answerLabel')}</span>
            <span className="melody-selection-count">
              {selection.length} / {sequence.notes.length}
            </span>
          </div>
          <div className="melody-selection-list" aria-live="polite" aria-atomic="true">
            {selection.length === 0 ? (
              <span className="melody-selection-empty">{t('melody.emptySelection')}</span>
            ) : (
              selection.map((note, noteIndex) => {
                const result = checked?.[noteIndex];
                const state = result ? (result.correct ? 'is-correct' : 'is-wrong') : '';
                const label = noteLabel(note, noteNaming);
                const content = (
                  <>
                    <span className="melody-index">{noteIndex + 1}</span>
                    <strong>{label}</strong>
                    {!checked && (
                      <span className="melody-remove" aria-hidden="true">
                        ×
                      </span>
                    )}
                  </>
                );

                if (checked) {
                  return (
                    <span
                      key={`${note.letter}${note.accidental ?? ''}${note.octave}-${noteIndex}`}
                      className={`melody-selection-item ${state}`}
                    >
                      {content}
                    </span>
                  );
                }

                return (
                  <button
                    key={`${note.letter}${note.accidental ?? ''}${note.octave}-${noteIndex}`}
                    type="button"
                    className={`melody-selection-item ${state}`}
                    onClick={() => handleRemoveAt(noteIndex)}
                    aria-label={t('melody.removeNote', { note: label })}
                    title={t('melody.removeNote', { note: label })}
                  >
                    {content}
                  </button>
                );
              })
            )}
          </div>
          {selection.length > 0 && !checked && (
            <div className="melody-selection-tools">
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={handleUndo}
              >
                {t('melody.undo')}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={handleClear}
              >
                {t('melody.clearSelection')}
              </button>
            </div>
          )}
        </div>

        <div className="melody-note-picker">
          <span className="melody-selection-label">{t('melody.availableNotes')}</span>
          <div
            className="preset-row melody-note-pool"
            role="group"
            aria-label={t('melody.availableNotes')}
          >
            {availableNotes.map((note) => {
              const noteKey = `${note.letter}${note.accidental ?? ''}${note.octave}`;
              const label = noteLabel(note, noteNaming);
              return (
                <button
                  key={noteKey}
                  type="button"
                  className="chip"
                  onClick={() => handlePick(note)}
                  disabled={
                    checked !== null || selection.length >= sequence.notes.length
                  }
                  aria-label={t('melody.pickNote', { note: label })}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <p className="field-hint">{t('melody.selectHint')}</p>
        </div>

        <div className="feedback-slot" aria-live="polite" aria-atomic="true">
          {checked && (
            <div className={`melody-feedback ${allCorrect ? 'is-correct' : 'is-wrong'}`}>
              <p>
                {timedOut
                  ? t('melody.timedOut')
                  : allCorrect
                    ? t('melody.correctAll')
                    : t('melody.tryAgain')}
              </p>
              <ul>
                {checked.map((note, noteIndex) => (
                  <li
                    key={`${note.expected.letter}${note.expected.octave}-${noteIndex}`}
                    className={note.correct ? 'is-correct' : 'is-wrong'}
                  >
                    <span className="melody-index">{noteIndex + 1}</span>
                    <strong>{noteLabel(note.expected, noteNaming)}</strong>
                    {!note.correct && (
                      <span>
                        {t('melody.yourAnswer', {
                          note: note.actual
                            ? noteLabel(note.actual, noteNaming)
                            : t('melody.noAnswer'),
                        })}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className={`melody-actions${checked ? ' is-static' : ''}`}>
          <button
            type="button"
            ref={nextButtonRef}
            className="btn btn-primary btn-large"
            onClick={checked ? handleNext : handleCheck}
            disabled={!checked && selection.length < sequence.notes.length}
          >
            {checked
              ? isLast
                ? t('melody.seeSummary')
                : t('melody.next')
              : t('melody.check')}
          </button>
          <button type="button" className="btn btn-secondary" onClick={handlePlay}>
            {t('melody.play')}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmQuit}
        title={t('session.quitTitle')}
        message={t('session.quitMessage')}
        confirmLabel={t('session.quitConfirm')}
        danger
        onCancel={() => setConfirmQuit(false)}
        onConfirm={() => {
          setConfirmQuit(false);
          onQuit();
        }}
      />
    </section>
  );
}
