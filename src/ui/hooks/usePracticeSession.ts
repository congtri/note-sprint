import { useCallback, useRef, useState } from 'react';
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
  sessionId: string | null;
  saveError: string | null;
  results: QuestionResult[];
  start: (config: ExerciseConfig) => void;
  submitAnswer: (raw: string | Note) => QuestionResult | null;
  next: () => void;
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
  const [sessionId, setSessionId] = useState<string | null>(null);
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

  const showQuestion = useCallback((generator: QuestionGenerator) => {
    const nextQuestion = generator.next();
    answeredRef.current = false;
    questionShownAtRef.current = Date.now();
    setQuestion(nextQuestion);
    setFeedback(null);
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

      setConfig(nextConfig);
      setSessionId(id);
      setAnsweredCount(0);
      setResults([]);
      setSummary(null);
      setSaveError(null);
      setPhase('active');
      showQuestion(generator);
    },
    [showQuestion],
  );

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
      };
      resultsRef.current = [...resultsRef.current, result];
      setAnsweredCount(resultsRef.current.length);
      setResults(resultsRef.current);
      setFeedback(result);
      return result;
    },
    [phase, question],
  );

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
      correctCount: summaryValue.correctCount,
      answeredCount: summaryValue.answeredCount,
      accuracy: summaryValue.accuracy,
      averageResponseTimeMs: summaryValue.averageResponseTimeMs,
      longestStreak: summaryValue.longestStreak,
      status: 'completed',
    };

    setSummary(summaryValue);
    setPhase('summary');

    if (results.length === 0) return;
    try {
      await onSave(session, toStoredResults(id, results, createId));
    } catch (error) {
      console.error('[practice] could not save session', error);
      setSaveError('This session could not be saved to local storage.');
    }
  }, [onSave]);

  const next = useCallback(() => {
    if (!feedback) return;
    if (isSessionComplete(configRef.current.questionCount, resultsRef.current.length)) {
      void finish();
      return;
    }
    const generator = generatorRef.current;
    if (generator) showQuestion(generator);
  }, [feedback, finish, showQuestion]);

  const discard = useCallback(() => {
    generatorRef.current = null;
    resultsRef.current = [];
    answeredRef.current = false;
    finishedRef.current = false;
    sessionIdRef.current = null;
    setPhase('setup');
    setQuestion(null);
    setFeedback(null);
    setSummary(null);
    setAnsweredCount(0);
    setResults([]);
    setSessionId(null);
    setSaveError(null);
  }, []);

  return {
    phase,
    config,
    question,
    feedback,
    summary,
    answeredCount,
    sessionId,
    saveError,
    results,
    start,
    submitAnswer,
    next,
    finish,
    discard,
  };
}
