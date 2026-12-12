import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createId, type ExerciseConfig } from '../../domain/exercise';
import { formatNote, notesEqual, transposeNote, type Note, type NoteLetter } from '../../domain/notes';
import {
  calculateDailySummary,
  calculateDailyTrend,
  calculatePracticeStreak,
  targetsFromQuestionResults,
  type WeakNoteTarget,
} from '../../domain/progress';
import type { AppSettings, ActiveSessionSnapshot, PracticePreset } from '../../storage/types';
import type {
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../../storage/types';
import {
  clearActiveSession,
  getActiveSession,
  saveActiveSession,
} from '../../storage/repository';
import { useI18n } from '../../i18n/I18nContext';
import type { MessageKey } from '../../i18n/messages';
import { ConfirmDialog } from '../components/Dialog';
import { ExerciseConfigFields } from '../components/ExerciseConfigFields';
import { MelodyReading } from '../components/MelodyReading';
import { PitchCheck } from '../components/PitchCheck';
import { ProgressBar } from '../components/ProgressBar';
import { Staff } from '../components/Staff';
import { Worksheet } from '../components/Worksheet';
import { usePracticeSession } from '../hooks/usePracticeSession';
import { noteLabel, keySignatureLabel, transpositionLabel } from '../noteLabels';
import { playFeedbackSound, playPianoNote } from '../sound';

const LETTERS: readonly NoteLetter[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const OCTAVES: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8];

type PracticeMode = 'reading' | 'listening' | 'melody' | 'pitch';
type ReadingAnswerMode = 'multiple-choice' | 'keyboard';

interface PracticeModeOption {
  id: PracticeMode;
  titleKey: MessageKey;
  descKey: MessageKey;
  ariaKey: MessageKey;
}

const PRACTICE_MODES: readonly PracticeModeOption[] = [
  {
    id: 'reading',
    titleKey: 'practice.mode.reading.title',
    descKey: 'practice.mode.reading.desc',
    ariaKey: 'practice.mode.reading.title',
  },
  {
    id: 'listening',
    titleKey: 'practice.mode.listening.title',
    descKey: 'practice.mode.listening.desc',
    ariaKey: 'practice.mode.listening.title',
  },
  {
    id: 'melody',
    titleKey: 'practice.mode.melody.title',
    descKey: 'practice.mode.melody.desc',
    ariaKey: 'melody.open',
  },
  {
    id: 'pitch',
    titleKey: 'practice.mode.pitch.title',
    descKey: 'practice.mode.pitch.desc',
    ariaKey: 'pitch.open',
  },
];

function PracticeModeIcon({ mode }: { mode: PracticeMode }) {
  if (mode === 'reading') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M3.5 7h17M3.5 11h17M3.5 15h17M3.5 19h17" strokeWidth={1.1} />
        <circle cx="14" cy="15" r="2.4" fill="currentColor" stroke="none" />
        <path d="M16.4 15V6.5" />
      </svg>
    );
  }

  if (mode === 'listening') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M6.5 9a5.5 5.5 0 1 1 11 0c0 2.6-1.6 3.9-3 5-1.1.9-1.7 1.9-1.7 3.1a2.4 2.4 0 0 1-4.8 0" />
        <path d="M9.5 9a2.5 2.5 0 0 1 5 0" />
      </svg>
    );
  }

  if (mode === 'melody') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M7 16V6.5l11-2V14" />
        <ellipse cx="4.7" cy="16.4" rx="2.3" ry="1.9" fill="currentColor" stroke="none" />
        <ellipse cx="15.7" cy="14.4" rx="2.3" ry="1.9" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17.5V21M9 21h6" />
    </svg>
  );
}

interface PracticePageProps {
  settings: AppSettings;
  sessions: readonly PracticeSession[];
  results: readonly PracticeQuestionResultRecord[];
  focusTargets: WeakNoteTarget[] | null;
  theme: 'light' | 'dark';
  onRememberConfig: (
    config: Pick<
      ExerciseConfig,
      | 'clefMode'
      | 'noteRange'
      | 'questionCount'
      | 'answerMode'
      | 'timeLimitSec'
      | 'sessionMode'
      | 'sessionDurationSec'
      | 'accidentalMode'
      | 'keySignature'
      | 'transposition'
    >,
  ) => void;
  onSaveSession: (
    session: PracticeSession,
    results: PracticeQuestionResultRecord[],
  ) => Promise<void>;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onClearFocus: () => void;
  onViewProgress: () => void;
  onSessionActiveChange: (active: boolean) => void;
}

export function PracticePage({
  settings,
  sessions,
  results,
  focusTargets,
  theme,
  onRememberConfig,
  onSaveSession,
  onUpdateSettings,
  onClearFocus,
  onViewProgress,
  onSessionActiveChange,
}: PracticePageProps) {
  const baseConfig = useMemo<ExerciseConfig>(
    () => ({
      clefMode: settings.defaultClef,
      noteRange: { ...settings.defaultNoteRange },
      questionCount: settings.defaultQuestionCount,
      answerMode: settings.defaultAnswerMode,
      timeLimitSec: settings.defaultTimeLimitSec,
      sessionMode: settings.defaultSessionMode,
      sessionDurationSec: settings.defaultSessionDurationSec,
      accidentalMode: settings.defaultAccidentalMode,
      keySignature: settings.defaultKeySignature,
      transposition: settings.defaultTransposition,
    }),
    [
      settings.defaultClef,
      settings.defaultNoteRange,
      settings.defaultQuestionCount,
      settings.defaultAnswerMode,
      settings.defaultTimeLimitSec,
      settings.defaultSessionMode,
      settings.defaultSessionDurationSec,
      settings.defaultAccidentalMode,
      settings.defaultKeySignature,
      settings.defaultTransposition,
    ],
  );

  const [draft, setDraft] = useState<ExerciseConfig>({
    ...baseConfig,
    targets: focusTargets ?? undefined,
  });
  const [practiceMode, setPracticeMode] = useState<PracticeMode>(
    baseConfig.answerMode === 'listening' ? 'listening' : 'reading',
  );
  const lastReadingAnswerMode = useRef<ReadingAnswerMode>(
    baseConfig.answerMode === 'keyboard' ? 'keyboard' : 'multiple-choice',
  );
  const [startError, setStartError] = useState<string | null>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [answerInput, setAnswerInput] = useState('');
  const [presetName, setPresetName] = useState('');
  const [resumeSnapshot, setResumeSnapshot] = useState<ActiveSessionSnapshot | null>(null);
  const [worksheetOpen, setWorksheetOpen] = useState(false);
  const [pitchCheckOpen, setPitchCheckOpen] = useState(false);
  const [melodyActive, setMelodyActive] = useState(false);
  const [melodyRunning, setMelodyRunning] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const answerInputRef = useRef<HTMLInputElement>(null);

  const { t, tp } = useI18n();
  const session = usePracticeSession(onSaveSession);
  const {
    phase,
    config,
    question,
    feedback,
    summary,
    answeredCount,
    timeRemainingMs,
    timeAttackRemainingMs,
    startedAt,
    sessionId,
  } = session;

  const label = (note: Note) => noteLabel(note, settings.noteNaming);
  const isListening = config.answerMode === 'listening';

  const handleNext = useCallback(() => {
    const nextQuestion = session.next();
    if (nextQuestion && config.answerMode === 'listening') {
      playPianoNote(
        transposeNote(nextQuestion.note, config.transposition),
        settings.noteSound,
      );
    }
  }, [session.next, config.answerMode, config.transposition, settings.noteSound]);

  const startSession = useCallback(
    (nextConfig: ExerciseConfig) => {
      const firstQuestion = session.start(nextConfig);
      if (nextConfig.answerMode === 'listening') {
        playPianoNote(
          transposeNote(firstQuestion.note, nextConfig.transposition),
          settings.noteSound,
        );
      }
    },
    [session.start, settings.noteSound],
  );

  useEffect(() => {
    onSessionActiveChange(phase === 'active' || melodyRunning);
  }, [phase, melodyRunning, onSessionActiveChange]);

  useEffect(() => {
    return () => onSessionActiveChange(false);
  }, [onSessionActiveChange]);

  useEffect(() => {
    setDraft({ ...baseConfig, targets: focusTargets ?? undefined });
    if (baseConfig.answerMode === 'listening') {
      setPracticeMode('listening');
    } else {
      lastReadingAnswerMode.current = baseConfig.answerMode;
      setPracticeMode('reading');
    }
  }, [baseConfig, focusTargets]);

  useEffect(() => {
    setAnswerInput('');
    if (phase !== 'active') return;
    answerInputRef.current?.focus();
  }, [phase, question?.id]);

  const daily = useMemo(
    () => calculateDailySummary(sessions, results),
    [sessions, results],
  );
  const streak = useMemo(() => calculatePracticeStreak(sessions), [sessions]);
  const trend = useMemo(() => calculateDailyTrend(sessions, results, 14), [sessions, results]);
  const goal = settings.dailyGoalQuestions;

  useEffect(() => {
    let cancelled = false;
    void getActiveSession().then((snapshot) => {
      if (!cancelled) setResumeSnapshot(snapshot);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Autosave the in-progress session after each answer/question change. The
  // short delay collapses React's batched state into one write.
  useEffect(() => {
    if (phase !== 'active' || !question || !sessionId || !startedAt) return;
    const snapshot: ActiveSessionSnapshot = {
      id: 'active',
      sessionId,
      startedAt,
      savedAt: new Date().toISOString(),
      config: session.config,
      results: session.results,
      question,
      feedback,
    };
    const timer = window.setTimeout(() => {
      void saveActiveSession(snapshot);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [
    phase,
    question,
    feedback,
    sessionId,
    startedAt,
    session.config,
    session.results,
  ]);

  useEffect(() => {
    if (phase === 'summary') void clearActiveSession();
  }, [phase]);

  const isTimeAttack = config.sessionMode === 'time-attack';
  const isUnlimited = !isTimeAttack && config.questionCount === 'unlimited';
  const total = config.questionCount === 'unlimited' ? null : config.questionCount;
  const isLastQuestion = !isTimeAttack && total !== null && answeredCount >= total;

  const handleAnswer = (answer: Note | string) => {
    const result = session.submitAnswer(answer);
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

      if (event.key === 'Enter' && feedback) {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // handleAnswer is intentionally recreated with the current question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, feedback, confirmQuit, session.submitAnswer, handleNext]);

  useEffect(() => {
    if (!settings.autoAdvance || phase !== 'active' || !feedback?.isCorrect) return;
    const timer = window.setTimeout(() => handleNext(), 900);
    return () => window.clearTimeout(timer);
  }, [settings.autoAdvance, phase, feedback, handleNext]);

  const updateDraft = (patch: Partial<ExerciseConfig>) => {
    setDraft((previous) => ({ ...previous, ...patch, targets: undefined }));
    if (patch.answerMode && patch.answerMode !== 'listening') {
      lastReadingAnswerMode.current = patch.answerMode;
      setPracticeMode('reading');
    }
    setStartError(null);
  };

  const selectMode = (mode: PracticeMode) => {
    setPracticeMode(mode);
    if (mode === 'reading') {
      setDraft((previous) => ({
        ...previous,
        answerMode: lastReadingAnswerMode.current,
      }));
    } else if (mode === 'listening') {
      setDraft((previous) => ({ ...previous, answerMode: 'listening' }));
    }
    setStartError(null);
  };

  const handleStart = () => {
    const configToStart: ExerciseConfig = {
      clefMode: draft.clefMode,
      noteRange: { ...draft.noteRange },
      questionCount: draft.questionCount,
      answerMode: draft.answerMode,
      timeLimitSec: draft.timeLimitSec,
      sessionMode: draft.sessionMode,
      sessionDurationSec: draft.sessionDurationSec,
      accidentalMode: draft.accidentalMode,
      keySignature: draft.keySignature,
      transposition: draft.transposition,
      targets: draft.targets,
    };
    try {
      startSession(configToStart);
      setResumeSnapshot(null);
      void clearActiveSession();
      onRememberConfig({
        clefMode: configToStart.clefMode,
        noteRange: configToStart.noteRange,
        questionCount: configToStart.questionCount,
        answerMode: configToStart.answerMode,
        timeLimitSec: configToStart.timeLimitSec,
        sessionMode: configToStart.sessionMode,
        sessionDurationSec: configToStart.sessionDurationSec,
        accidentalMode: configToStart.accidentalMode,
        keySignature: configToStart.keySignature,
        transposition: configToStart.transposition,
      });
      if (focusTargets) onClearFocus();
    } catch {
      setStartError('rangeEmpty');
    }
  };

  const handlePrimaryAction = () => {
    if (practiceMode === 'melody') {
      setMelodyRunning(true);
      setMelodyActive(true);
      return;
    }
    if (practiceMode === 'pitch') {
      setPitchCheckOpen(true);
      return;
    }
    handleStart();
  };

  const handleSavePreset = () => {
    const name = presetName.trim().slice(0, 40);
    if (!name) return;
    const preset: PracticePreset = {
      id: createId(),
      name,
      clefMode: draft.clefMode,
      noteRange: { ...draft.noteRange },
      questionCount: draft.questionCount,
      answerMode: draft.answerMode,
      timeLimitSec: draft.timeLimitSec,
      sessionMode: draft.sessionMode,
      sessionDurationSec: draft.sessionDurationSec,
      accidentalMode: draft.accidentalMode,
      keySignature: draft.keySignature,
      transposition: draft.transposition,
    };
    void onUpdateSettings({
      presets: [...settings.presets, preset].slice(-20),
    });
    setPresetName('');
  };

  const applyPreset = (preset: PracticePreset) => {
    setDraft((previous) => ({
      ...previous,
      clefMode: preset.clefMode,
      noteRange: { ...preset.noteRange },
      questionCount: preset.questionCount,
      answerMode: preset.answerMode,
      timeLimitSec: preset.timeLimitSec,
      sessionMode: preset.sessionMode,
      sessionDurationSec: preset.sessionDurationSec,
      accidentalMode: preset.accidentalMode,
      keySignature: preset.keySignature,
      transposition: preset.transposition,
      targets: undefined,
    }));
    if (preset.answerMode === 'listening') {
      setPracticeMode('listening');
    } else {
      lastReadingAnswerMode.current = preset.answerMode;
      setPracticeMode('reading');
    }
    setStartError(null);
    onClearFocus();
  };

  const deletePreset = (presetId: string) => {
    void onUpdateSettings({
      presets: settings.presets.filter((preset) => preset.id !== presetId),
    });
  };

  const handleBackToSetup = () => {
    setDraft({ ...session.config, targets: undefined });
    if (session.config.answerMode === 'listening') {
      setPracticeMode('listening');
    } else {
      lastReadingAnswerMode.current = session.config.answerMode;
      setPracticeMode('reading');
    }
    session.discard();
    onClearFocus();
    setResumeSnapshot(null);
    void clearActiveSession();
  };

  const handlePracticeAgain = () => {
    setResumeSnapshot(null);
    void clearActiveSession();
    startSession(session.config);
  };

  const handlePracticeMissed = () => {
    const missed = session.results.filter((result) => !result.isCorrect);
    const targets = targetsFromQuestionResults(missed);
    if (targets.length === 0) return;
    const questionCount =
      targets.length <= 10 ? 10 : targets.length <= 20 ? 20 : 50;
    setResumeSnapshot(null);
    void clearActiveSession();
    startSession({
      ...session.config,
      sessionMode: 'questions',
      questionCount,
      targets,
    });
  };

  const handleResume = () => {
    if (!resumeSnapshot) return;
    const questionAfterResume = session.resume(resumeSnapshot);
    if (
      questionAfterResume &&
      resumeSnapshot.feedback === null &&
      resumeSnapshot.config.answerMode === 'listening'
    ) {
      playPianoNote(
        transposeNote(questionAfterResume.note, resumeSnapshot.config.transposition),
        settings.noteSound,
      );
    }
    setResumeSnapshot(null);
  };

  const handleDiscardResume = () => {
    setResumeSnapshot(null);
    void clearActiveSession();
  };

  const handleQuit = () => {
    if (answeredCount === 0) {
      handleBackToSetup();
      return;
    }
    setConfirmQuit(true);
  };

  if (melodyActive) {
    return (
      <MelodyReading
        config={draft}
        noteNaming={settings.noteNaming}
        noteSound={settings.noteSound}
        soundEnabled={settings.soundEnabled}
        theme={theme}
        onRunningChange={setMelodyRunning}
        onQuit={() => {
          setMelodyRunning(false);
          setMelodyActive(false);
        }}
      />
    );
  }

  if (phase === 'active' && question) {
    const answerButtonClass = (answer: Note) => {
      if (!feedback) return 'answer-button';
      if (notesEqual(answer, question.note)) return 'answer-button is-correct';
      if (feedback.userAnswer && notesEqual(answer, feedback.userAnswer)) {
        return 'answer-button is-wrong';
      }
      return 'answer-button is-dimmed';
    };

    const timeLimitMs = config.timeLimitSec * 1000;
    const timePercent =
      timeLimitMs > 0 && timeRemainingMs !== null
        ? Math.max(0, Math.min(100, (timeRemainingMs / timeLimitMs) * 100))
        : 0;
    const secondsLeft = Math.max(0, Math.ceil((timeRemainingMs ?? 0) / 1000));
    const timeIsUrgent = timeRemainingMs !== null && timeRemainingMs <= 3000;
    const attackTotalMs = config.sessionDurationSec * 1000;
    const attackRemaining = timeAttackRemainingMs ?? attackTotalMs;
    const attackSecondsLeft = Math.max(0, Math.ceil(attackRemaining / 1000));
    const attackPercent = Math.max(
      0,
      Math.min(100, ((attackTotalMs - attackRemaining) / attackTotalMs) * 100),
    );
    const attackIsUrgent = timeAttackRemainingMs !== null && timeAttackRemainingMs <= 10000;

    return (
      <section className="page practice-page">
        <div className="session-bar glass-secondary">
          <div className="session-meta">
            <span className="session-count">
              {isTimeAttack
                ? t('session.timeAttackProgress', {
                    answered: answeredCount,
                    seconds: config.sessionDurationSec,
                  })
                : isUnlimited
                  ? t('session.answeredUnlimited', { answered: answeredCount })
                  : t('session.answeredProgress', {
                      answered: Math.min(answeredCount, total ?? 0),
                      total: total ?? 0,
                    })}
            </span>
            <span className="session-clef">
              {question.clef === 'treble' ? t('clef.label.treble') : t('clef.label.bass')}
            </span>
          </div>
          <div className="session-actions">
            {(isUnlimited || isTimeAttack) && (isTimeAttack || answeredCount > 0) && (
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => void session.finish()}
              >
                {t('session.finish')}
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-small" onClick={handleQuit}>
              {t('session.quit')}
            </button>
          </div>
        </div>

        {isTimeAttack ? (
          <ProgressBar
            value={attackTotalMs - attackRemaining}
            max={attackTotalMs}
            label={t('session.timeAttackProgressLabel', { seconds: attackSecondsLeft })}
          />
        ) : total !== null ? (
          <ProgressBar
            value={answeredCount}
            max={total}
            label={t('session.progressLabel', { answered: answeredCount, total })}
          />
        ) : (
          <ProgressBar
            value={answeredCount}
            max={Math.max(answeredCount, 1)}
            label={t('session.progressLabelUnlimited', { answered: answeredCount })}
          />
        )}

        {isTimeAttack && timeAttackRemainingMs !== null ? (
          <div
            className={`answer-timer ${attackIsUrgent ? 'is-urgent' : ''}`}
            role="timer"
            aria-label={t('session.timeAttackRemainingLabel', {
              seconds: attackSecondsLeft,
            })}
          >
            <span className="answer-timer-label">
              <span aria-hidden="true">⏱ </span>
              {t('session.timeAttackRemaining', { seconds: attackSecondsLeft })}
            </span>
            <div className="answer-timer-track" aria-hidden="true">
              <div className="answer-timer-fill" style={{ width: `${attackPercent}%` }} />
            </div>
          </div>
        ) : (
          config.timeLimitSec > 0 &&
          timeRemainingMs !== null && (
            <div
              className={`answer-timer ${timeIsUrgent ? 'is-urgent' : ''}`}
              role="timer"
              aria-label={t('session.timeRemainingLabel', { seconds: secondsLeft })}
            >
              <span className="answer-timer-label">
                <span aria-hidden="true">⏱ </span>
                {t('session.timeRemaining', { seconds: secondsLeft })}
              </span>
              <div className="answer-timer-track" aria-hidden="true">
                <div className="answer-timer-fill" style={{ width: `${timePercent}%` }} />
              </div>
            </div>
          )
        )}

        {isListening && !feedback ? (
          <div className="staff-card listening-card">
            <button
              type="button"
              className="listen-button"
              onClick={() =>
                playPianoNote(
                  transposeNote(question.note, config.transposition),
                  settings.noteSound,
                )
              }
              aria-label={t('session.playListenNote')}
            >
              <span className="listen-icon" aria-hidden="true">
                ♪
              </span>
              <span>{t('session.listenPrompt')}</span>
            </button>
            <span className="staff-tap-hint">{t('session.listenHint')}</span>
          </div>
        ) : (
          <div
            className="staff-card staff-play"
            role="button"
            tabIndex={0}
            onClick={() =>
              playPianoNote(
                transposeNote(question.note, config.transposition),
                settings.noteSound,
              )
            }
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                event.stopPropagation();
                playPianoNote(
                  transposeNote(question.note, config.transposition),
                  settings.noteSound,
                );
              }
            }}
            aria-label={t('staff.playNote', { note: label(question.note) })}
          >
            <Staff
              clef={question.clef}
              note={question.note}
              theme={theme}
              keySignature={config.keySignature}
            />
            <span className="staff-tap-hint">{t('staff.tapHint')}</span>
          </div>
        )}

        <div className="answer-area">
          <h2 className="question-heading">
            {isListening ? t('session.questionListening') : t('session.question')}
            {!isListening && <span className="keyboard-hint">A4</span>}
          </h2>

          {config.answerMode === 'multiple-choice' || isListening ? (
            <>
              <p className="field-hint">{t('session.answerExample')}</p>
              <div
                className="answer-grid answer-grid-choice"
                role="group"
                aria-label={t('session.answerChoices')}
              >
                {question.choices.map((choice) => {
                  const choiceKey = formatNote(choice);
                  const choiceLabel = label(choice);
                  return (
                    <button
                      key={choiceKey}
                      type="button"
                      className={answerButtonClass(choice)}
                      onClick={() => handleAnswer(choice)}
                      disabled={feedback !== null}
                      aria-label={t('session.answerOption', { letter: choiceLabel })}
                    >
                      {choiceLabel}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="keyboard-answer">
              <label className="answer-input-field" htmlFor="note-letter-input">
                <span>{t('session.noteLetterLabel')}</span>
                <input
                  id="note-letter-input"
                  ref={answerInputRef}
                  className="letter-input letter-input-wide"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={3}
                  placeholder="C#4"
                  disabled={feedback !== null}
                  value={answerInput}
                  onChange={(event) => {
                    const raw = event.target.value
                      .replace(/[^A-Ga-g#b0-9]/g, '')
                      .slice(0, 3);
                    const value =
                      raw.length > 0
                        ? raw[0]!.toUpperCase() + raw.slice(1).toLowerCase()
                        : '';
                    setAnswerInput(value);
                    if (/^[A-G][#b]?[0-9]$/.test(value)) {
                      handleAnswer(value);
                      setAnswerInput('');
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    const answer = session.submitAnswer(answerInput);
                    if (answer) {
                      event.preventDefault();
                      playFeedbackSound(answer.isCorrect, settings.soundEnabled);
                      setAnswerInput('');
                    }
                  }}
                />
              </label>
              <p className="field-hint centered">{t('session.answerExample')}</p>
              <span className="keypad-label">1 · {t('session.letterGroup')}</span>
              <div
                className="answer-grid answer-grid-compact"
                role="group"
                aria-label={t('session.letterGroup')}
              >
                {LETTERS.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    className="answer-button answer-button-compact"
                    onClick={() => {
                      setAnswerInput(letter);
                      answerInputRef.current?.focus();
                    }}
                    disabled={feedback !== null}
                    aria-label={t('session.letterOption', { letter })}
                  >
                    {letter}
                  </button>
                ))}
              </div>
              <span className="keypad-label">2 · {t('session.octaveGroup')}</span>
              <div
                className="answer-grid answer-grid-compact answer-grid-octave"
                role="group"
                aria-label={t('session.octaveGroup')}
              >
                {OCTAVES.map((octave) => (
                  <button
                    key={octave}
                    type="button"
                    className="answer-button answer-button-compact"
                    onClick={() => {
                      handleAnswer(`${answerInput}${octave}`);
                      setAnswerInput('');
                    }}
                    disabled={feedback !== null || !/^[A-G]$/.test(answerInput)}
                    aria-label={t('session.octaveOption', { octave })}
                  >
                    {octave}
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
              <strong>
                {feedback.timedOut
                  ? t('session.timedOut')
                  : feedback.isCorrect
                    ? t('session.correct')
                    : t('session.wrong')}
              </strong>
              <span>
                {feedback.timedOut
                  ? t('session.timedOutDetail', {
                      note: label(feedback.question.note),
                    })
                  : feedback.isCorrect
                    ? t('session.correctDetail', {
                        note: label(feedback.question.note),
                      })
                    : t('session.correctAnswer', {
                        note: label(feedback.question.note),
                      })}
              </span>
            </div>
          )}
        </div>

        {feedback && (
          <div className="next-row">
            <button
              type="button"
              className="btn btn-primary btn-large"
              onClick={handleNext}
              autoFocus
            >
              {isLastQuestion ? t('session.seeSummary') : t('session.next')}
            </button>
          </div>
        )}

        <ConfirmDialog
          open={confirmQuit}
          title={t('session.quitTitle')}
          message={t('session.quitMessage')}
          confirmLabel={t('session.quitConfirm')}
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
          <p className="eyebrow">{t('summary.complete')}</p>
          <p className="summary-accuracy">
            {Math.round(summary.accuracy * 100)}
            <span>%</span>
          </p>
          <p className="summary-caption">
            {tp('summary.accuracyCaption', summary.answeredCount)}
          </p>

          {session.saveError && (
            <p className="alert alert-error" role="alert">
              {t('summary.saveError')}
            </p>
          )}

          <dl className="stat-grid">
            <div>
              <dt>{t('summary.correct')}</dt>
              <dd>
                {summary.correctCount} / {summary.answeredCount}
              </dd>
            </div>
            <div>
              <dt>{t('summary.avgResponse')}</dt>
              <dd>{formatMs(summary.averageResponseTimeMs)}</dd>
            </div>
            <div>
              <dt>{t('summary.longestStreak')}</dt>
              <dd>{summary.longestStreak}</dd>
            </div>
            <div>
              <dt>{t('summary.mode')}</dt>
              <dd>
                {isTimeAttack
                  ? t('summary.timeAttackMode', { seconds: config.sessionDurationSec })
                  : config.answerMode === 'keyboard'
                    ? t('answerMode.keyboard')
                    : config.answerMode === 'listening'
                      ? t('answerMode.listening')
                      : t('answerMode.multipleChoice')}
              </dd>
            </div>
            {isTimeAttack && (
              <div>
                <dt>{t('summary.speed')}</dt>
                <dd>
                  {(
                    summary.correctCount /
                    Math.max(1, config.sessionDurationSec / 60)
                  ).toFixed(1)}
                </dd>
              </div>
            )}
            {config.keySignature !== 'C' && (
              <div>
                <dt>{t('summary.key')}</dt>
                <dd>{keySignatureLabel(config.keySignature, t)}</dd>
              </div>
            )}
            {config.transposition !== 0 && (
              <div>
                <dt>{t('summary.transposition')}</dt>
                <dd>{transpositionLabel(config.transposition, t)}</dd>
              </div>
            )}
          </dl>

          {missed.length > 0 && (
            <details className="review">
              <summary>{tp('summary.review', missed.length)}</summary>
              <ul className="review-list">
                {missed.map((result) => (
                  <li key={result.question.id}>
                    <span className="review-note">{label(result.question.note)}</span>
                    <span className="review-meta">
                      {result.userAnswer
                        ? t('summary.clefYouAnswered', {
                            clef:
                              result.question.clef === 'treble'
                                ? t('clef.label.treble')
                                : t('clef.label.bass'),
                            answer: label(result.userAnswer),
                          })
                        : t('summary.clefTimedOut', {
                            clef:
                              result.question.clef === 'treble'
                                ? t('clef.label.treble')
                                : t('clef.label.bass'),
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
            {missed.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handlePracticeMissed}
              >
                {t('summary.practiceMissed')}
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={handleBackToSetup}>
              {t('summary.backToSetup')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onViewProgress}>
              {t('summary.viewProgress')}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const primaryLabel =
    practiceMode === 'pitch' ? t('practice.startPitch') : t('practice.start');

  return (
    <section className="page practice-page">
      <header className="page-heading">
        <h1>{t('practice.title')}</h1>
        <p>{t('practice.subtitle')}</p>
      </header>

      {resumeSnapshot && (
        <div className="resume-banner" role="status">
          <div>
            <strong>{t('practice.resumeTitle')}</strong>
            <p>{tp('practice.resumeDesc', resumeSnapshot.results.length)}</p>
          </div>
          <div className="resume-actions">
            <button type="button" className="btn btn-primary btn-small" onClick={handleResume}>
              {t('practice.resume')}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={handleDiscardResume}
            >
              {t('practice.discardSaved')}
            </button>
          </div>
        </div>
      )}

      <div className="daily-card">
        <div className="daily-main">
          <p className="eyebrow">{t('practice.today')}</p>
          <p className="daily-value">
            {daily.questions === 0
              ? t('practice.noPracticeYet')
              : tp('practice.todaySummary', daily.questions, {
                  accuracy: Math.round(daily.accuracy * 100),
                })}
          </p>
          {goal > 0 && (
            <div className="daily-goal">
              <ProgressBar
                value={daily.questions}
                max={goal}
                label={t('practice.goalProgress', { done: daily.questions, goal })}
              />
              <span className={`daily-goal-text ${daily.questions >= goal ? 'is-done' : ''}`}>
                {daily.questions >= goal
                  ? t('practice.goalReached')
                  : t('practice.goalProgress', { done: daily.questions, goal })}
              </span>
            </div>
          )}
          <p className="daily-streak">
            {streak.current > 0 ? tp('practice.streak', streak.current) : t('practice.streakNone')}
          </p>
        </div>
        <div className="daily-side">
          <span className="daily-sessions">{tp('practice.sessions', daily.sessions)}</span>
          <div className="trend-dots" aria-hidden="true">
            {trend.map((point) => (
              <span
                key={point.date}
                className={`trend-dot-cell ${point.questions > 0 ? 'is-active' : ''}`}
                title={`${point.date}: ${point.questions}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="card mode-card">
        <div className="card-heading">
          <h2>{t('practice.modeTitle')}</h2>
          <p>{t('practice.modeSubtitle')}</p>
        </div>

        {focusTargets && focusTargets.length > 0 && (
          <div className="weak-banner">
            <div>
              <strong>{t('practice.weakFocus')}</strong>
              <p>{tp('practice.weakFocus', focusTargets.length)}</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => {
                onClearFocus();
                setDraft((previous) => ({ ...previous, targets: undefined }));
              }}
            >
              {t('practice.clear')}
            </button>
          </div>
        )}

        <div
          className="mode-grid"
          role="group"
          aria-label={t('practice.modeGroupLabel')}
        >
          {PRACTICE_MODES.map((option) => {
            const active = practiceMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className={`mode-tile ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                aria-label={t(option.ariaKey)}
                onClick={() => selectMode(option.id)}
              >
                <span className="mode-tile-icon" aria-hidden="true">
                  <PracticeModeIcon mode={option.id} />
                </span>
                <span className="mode-tile-text">
                  <span className="mode-tile-title">{t(option.titleKey)}</span>
                  <span className="mode-tile-desc">{t(option.descKey)}</span>
                </span>
                <span className="mode-tile-check" aria-hidden="true">
                  ✓
                </span>
              </button>
            );
          })}
        </div>

        <div className="mode-action">
          {startError && (
            <p className="alert alert-error" role="alert">
              {t('practice.rangeEmpty')}
            </p>
          )}
          <button
            type="button"
            className="btn btn-primary btn-large btn-block"
            onClick={handlePrimaryAction}
          >
            {primaryLabel}
          </button>
        </div>
      </div>

      <section className="card settings-card" aria-labelledby="practice-settings-title">
        <div className="settings-header">
          <div className="card-heading">
            <h2 id="practice-settings-title">{t('practice.settingsTitle')}</h2>
            <p>{t('practice.settingsSubtitle')}</p>
          </div>
          <button
            type="button"
            className={`settings-toggle ${settingsOpen ? 'is-open' : ''}`}
            aria-expanded={settingsOpen}
            aria-controls="practice-settings-panel"
            aria-label={
              settingsOpen ? t('practice.hideSettings') : t('practice.showSettings')
            }
            onClick={() => setSettingsOpen((open) => !open)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>

        <div
          id="practice-settings-panel"
          className="settings-panel"
          hidden={!settingsOpen}
        >
            <div className="presets-block">
          <div className="presets-heading">
            <h3>{t('practice.presets')}</h3>
            <p>{t('practice.presetsHint')}</p>
          </div>
          {settings.presets.length > 0 && (
            <div className="preset-row">
              {settings.presets.map((preset) => (
                <span className="preset-chip" key={preset.id}>
                  <button
                    type="button"
                    className="preset-apply"
                    onClick={() => applyPreset(preset)}
                    aria-label={t('practice.applyPreset', { name: preset.name })}
                  >
                    {preset.name}
                  </button>
                  <button
                    type="button"
                    className="preset-remove"
                    onClick={() => deletePreset(preset.id)}
                    aria-label={t('practice.deletePreset', { name: preset.name })}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="preset-save">
            <label className="preset-input-label">
              <span>{t('practice.presetName')}</span>
              <input
                className="preset-name-input"
                type="text"
                maxLength={40}
                value={presetName}
                placeholder={t('practice.presetNamePlaceholder')}
                onChange={(event) => setPresetName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleSavePreset();
                  }
                }}
              />
            </label>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={handleSavePreset}
              disabled={presetName.trim().length === 0}
            >
              {t('practice.savePreset')}
            </button>
          </div>
        </div>

        <ExerciseConfigFields
          value={draft}
          onChange={updateDraft}
          idPrefix="practice"
          answerModes={
            practiceMode === 'reading'
              ? (['multiple-choice', 'keyboard'] as const)
              : []
          }
        />

        <div className="settings-tools">
          <button
            type="button"
            className="btn btn-secondary btn-block worksheet-open"
            onClick={() => setWorksheetOpen(true)}
          >
            {t('worksheet.open')}
          </button>
          <p className="field-hint centered">{t('practice.footerHint')}</p>
        </div>
        </div>
      </section>

      <Worksheet
        open={worksheetOpen}
        config={draft}
        onClose={() => setWorksheetOpen(false)}
      />
      <PitchCheck
        open={pitchCheckOpen}
        config={draft}
        noteNaming={settings.noteNaming}
        noteSound={settings.noteSound}
        soundEnabled={settings.soundEnabled}
        theme={theme}
        onClose={() => setPitchCheckOpen(false)}
      />
    </section>
  );
}

function formatMs(value: number): string {
  if (value < 1000) return `${Math.round(value)} ms`;
  return `${(value / 1000).toFixed(1)} s`;
}
