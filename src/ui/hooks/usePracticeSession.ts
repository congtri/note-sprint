import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_EXERCISE_CONFIG,
  createId,
  createQuestionGenerator,
  isAnswerCorrect,
  isSessionComplete,
  parseNoteAnswer,
  summarizeResults,
  type ExerciseConfig,
  type Question,
  type QuestionGenerator,
  type QuestionResult,
  type SessionSummary,
} from '../../domain/exercise';
import { toStoredResults } from '../../domain/progress';
import type {
  ActiveSessionSnapshot,
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../../storage/types';
import type { Note } from '../../domain/notes';

export type PracticePhase = 'setup' | 'active' | 'summary';

export interface SavedSession {
  session: PracticeSession;
  results: PracticeQuestionResultRecord[];
}

export interface PracticeSessionController {
  phase: PracticePhase;
  config: ExerciseConfig;
  question: Question | null;
  feedback: QuestionResult | null;
  summary: SessionSummary | null;
  answeredCount: number;
  /** Milliseconds left on the current question, or null when untimed. */
  timeRemainingMs: number | null;
  /** Milliseconds left in a time-attack session, or null in question mode. */
  timeAttackRemainingMs: number | null;
  sessionId: string | null;
  startedAt: string | null;
  saveError: string | null;
  results: QuestionResult[];
  start: (config: ExerciseConfig) => Question;
  resume: (snapshot: ActiveSessionSnapshot) => Question | null;
  submitAnswer: (raw: string | Note) => QuestionResult | null;
  next: () => Question | null;
  finish: () => Promise<void>;
  discard: () => void;
}

export function usePracticeSession(
  onSave: (session: PracticeSession, results: PracticeQuestionResultRecord[]) => Promise<void>,
): PracticeSessionController {
  const [phase, setPhase] = useState<PracticePhase>('setup');
  const [config, setConfig] = useState<ExerciseConfig>(DEFAULT_EXERCISE_CONFIG);
  const [question, setQuestion] = useState<Question | null>(null);
  const [feedback, setFeedback] = useState<QuestionResult | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [timeRemainingMs, setTimeRemainingMs] = useState<number | null>(null);
  const [timeAttackRemainingMs, setTimeAttackRemainingMs] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [results, setResults] = useState<QuestionResult[]>([]);

  const generatorRef = useRef<QuestionGenerator | null>(null);
  const configRef = useRef<ExerciseConfig>(DEFAULT_EXERCISE_CONFIG);
  const resultsRef = useRef<QuestionResult[]>([]);
  const questionShownAtRef = useRef(0);
  const answeredRef = useRef(false);
  const finishedRef = useRef(false);
  const sessionIdRef = useRef<string | null>(null);
  const startedAtRef = useRef<string>('');
  const timeAttackDeadlineRef = useRef<number | null>(null);

  const showQuestion = useCallback((generator: QuestionGenerator): Question => {
    const nextQuestion = generator.next();
    answeredRef.current = false;
    questionShownAtRef.current = Date.now();
    const limitSec =
      configRef.current.sessionMode === 'time-attack'
        ? 0
        : configRef.current.timeLimitSec;
    setTimeRemainingMs(limitSec > 0 ? limitSec * 1000 : null);
    setQuestion(nextQuestion);
    setFeedback(null);
    return nextQuestion;
  }, []);

  const start = useCallback(
    (nextConfig: ExerciseConfig) => {
      const generator = createQuestionGenerator(nextConfig);
      generatorRef.current = generator;
      configRef.current = nextConfig;
      resultsRef.current = [];
      answeredRef.current = false;
      finishedRef.current = false;
      startedAtRef.current = new Date().toISOString();
      const id = createId();
      sessionIdRef.current = id;
      timeAttackDeadlineRef.current =
        nextConfig.sessionMode === 'time-attack'
          ? Date.now() + nextConfig.sessionDurationSec * 1000
          : null;

      setConfig(nextConfig);
      setSessionId(id);
      setStartedAt(startedAtRef.current);
      setAnsweredCount(0);
      setResults([]);
      setSummary(null);
      setSaveError(null);
      setTimeAttackRemainingMs(
        nextConfig.sessionMode === 'time-attack'
          ? nextConfig.sessionDurationSec * 1000
          : null,
      );
      setPhase('active');
      return showQuestion(generator);
    },
    [showQuestion],
  );

  const resume = useCallback((snapshot: ActiveSessionSnapshot) => {
    const generator = createQuestionGenerator(snapshot.config);
    generatorRef.current = generator;
    configRef.current = snapshot.config;
    resultsRef.current = [...snapshot.results];
    answeredRef.current = snapshot.feedback !== null;
    finishedRef.current = false;
    sessionIdRef.current = snapshot.sessionId;
    startedAtRef.current = snapshot.startedAt;
    questionShownAtRef.current = Date.now();

    if (snapshot.config.sessionMode === 'time-attack') {
      const elapsed = Date.now() - Date.parse(snapshot.startedAt);
      const remaining = Math.max(
        0,
        snapshot.config.sessionDurationSec * 1000 - elapsed,
      );
      timeAttackDeadlineRef.current = Date.now() + remaining;
      setTimeAttackRemainingMs(remaining);
    } else {
      timeAttackDeadlineRef.current = null;
      setTimeAttackRemainingMs(null);
    }

    setConfig(snapshot.config);
    setSessionId(snapshot.sessionId);
    setStartedAt(snapshot.startedAt);
    setAnsweredCount(snapshot.results.length);
    setResults([...snapshot.results]);
    setSummary(null);
    setSaveError(null);
    setQuestion(snapshot.question);
    setFeedback(snapshot.feedback);
    setPhase('active');

    if (!snapshot.question) {
      return showQuestion(generator);
    }
    return snapshot.question;
  }, [showQuestion]);

  const submitAnswer = useCallback(
    (raw: string | Note) => {
      if (phase !== 'active' || !question || answeredRef.current) return null;
      const answer = typeof raw === 'string' ? parseNoteAnswer(raw) : raw;
      if (!answer) return null;

      answeredRef.current = true;
      const result: QuestionResult = {
        question,
        userAnswer: answer,
        isCorrect: isAnswerCorrect(question, answer),
        responseTimeMs: Math.max(0, Date.now() - questionShownAtRef.current),
        answeredAt: new Date().toISOString(),
        timedOut: false,
      };
      resultsRef.current = [...resultsRef.current, result];
      setAnsweredCount(resultsRef.current.length);
      setResults(resultsRef.current);
      setFeedback(result);
      setTimeRemainingMs(null);
      return result;
    },
    [phase, question],
  );

  const handleTimeout = useCallback(() => {
    if (phase !== 'active' || !question || answeredRef.current) return;
    const limitSec = configRef.current.timeLimitSec;
    if (limitSec <= 0) return;

    answeredRef.current = true;
    const result: QuestionResult = {
      question,
      userAnswer: null,
      isCorrect: false,
      responseTimeMs: limitSec * 1000,
      answeredAt: new Date().toISOString(),
      timedOut: true,
    };
    resultsRef.current = [...resultsRef.current, result];
    setAnsweredCount(resultsRef.current.length);
    setResults(resultsRef.current);
    setFeedback(result);
    setTimeRemainingMs(null);
  }, [phase, question]);

  useEffect(() => {
    const limitSec = config.sessionMode === 'time-attack' ? 0 : config.timeLimitSec;
    if (phase !== 'active' || !question || feedback || limitSec <= 0) {
      setTimeRemainingMs(null);
      return;
    }

    const deadline = questionShownAtRef.current + limitSec * 1000;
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
  }, [phase, question, feedback, config.timeLimitSec, config.sessionMode, handleTimeout]);

  const finish = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;

    const results = resultsRef.current;
    const currentConfig = configRef.current;
    const summaryValue = summarizeResults(results);
    const completedAt = new Date().toISOString();
    const id = sessionIdRef.current ?? createId();
    const session: PracticeSession = {
      id,
      startedAt: startedAtRef.current || completedAt,
      completedAt,
      clefMode: currentConfig.clefMode,
      noteRange: { ...currentConfig.noteRange },
      questionCount: currentConfig.questionCount,
      answerMode: currentConfig.answerMode,
      timeLimitSec: currentConfig.timeLimitSec,
      sessionMode: currentConfig.sessionMode,
      sessionDurationSec: currentConfig.sessionDurationSec,
      accidentalMode: currentConfig.accidentalMode,
      keySignature: currentConfig.keySignature,
      transposition: currentConfig.transposition,
      correctCount: summaryValue.correctCount,
      answeredCount: summaryValue.answeredCount,
      accuracy: summaryValue.accuracy,
      averageResponseTimeMs: summaryValue.averageResponseTimeMs,
      longestStreak: summaryValue.longestStreak,
      status: 'completed',
    };

    setSummary(summaryValue);
    setTimeRemainingMs(null);
    setTimeAttackRemainingMs(null);
    setPhase('summary');

    if (results.length === 0) return;
    try {
      await onSave(session, toStoredResults(id, results, createId));
    } catch (error) {
      console.error('[practice] could not save session', error);
      setSaveError('This session could not be saved to local storage.');
    }
  }, [onSave]);

  // Overall countdown for timed sprints. Finishing here saves whatever was
  // answered, even if the configured question count was not reached.
  useEffect(() => {
    if (phase !== 'active' || config.sessionMode !== 'time-attack') {
      setTimeAttackRemainingMs(null);
      return;
    }
    const deadline = timeAttackDeadlineRef.current;
    if (deadline === null) return;

    const update = () => {
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        setTimeAttackRemainingMs(0);
        void finish();
        return;
      }
      setTimeAttackRemainingMs(remaining);
    };

    update();
    const interval = window.setInterval(update, 100);
    return () => window.clearInterval(interval);
  }, [phase, config.sessionMode, finish]);

  const next = useCallback((): Question | null => {
    if (!feedback) return null;
    if (
      configRef.current.sessionMode !== 'time-attack' &&
      isSessionComplete(configRef.current.questionCount, resultsRef.current.length)
    ) {
      void finish();
      return null;
    }
    const generator = generatorRef.current;
    return generator ? showQuestion(generator) : null;
  }, [feedback, finish, showQuestion]);

  const discard = useCallback(() => {
    generatorRef.current = null;
    resultsRef.current = [];
    answeredRef.current = false;
    finishedRef.current = false;
    sessionIdRef.current = null;
    timeAttackDeadlineRef.current = null;
    setPhase('setup');
    setQuestion(null);
    setFeedback(null);
    setSummary(null);
    setAnsweredCount(0);
    setTimeRemainingMs(null);
    setTimeAttackRemainingMs(null);
    setResults([]);
    setSessionId(null);
    setStartedAt(null);
    setSaveError(null);
  }, []);

  return {
    phase,
    config,
    question,
    feedback,
    summary,
    answeredCount,
    timeRemainingMs,
    timeAttackRemainingMs,
    sessionId,
    startedAt,
    saveError,
    results,
    start,
    resume,
    submitAnswer,
    next,
    finish,
    discard,
  };
}
