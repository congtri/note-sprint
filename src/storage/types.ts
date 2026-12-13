import type {
  AccidentalMode,
  AnswerMode,
  ExerciseConfig,
  Question,
  QuestionCount,
  QuestionResult,
  SessionDurationSec,
  SessionMode,
  TimeLimitSec,
} from '../domain/exercise';
import type {
  Accidental,
  Clef,
  ClefMode,
  KeySignatureName,
  NoteLetter,
  NoteRange,
} from '../domain/notes';
import type { Language } from '../i18n/language';

export type ThemePreference = 'light' | 'dark' | 'system';
export type NoteSound = 'piano' | 'synth';
export type NoteNaming = 'letter' | 'solfege';
export type DailyGoalQuestions = 0 | 10 | 20 | 30 | 50;
/** Seconds a flashcard note stays visible before the answer choices appear. */
export type FlashcardRevealSec = 1 | 2 | 3 | 5 | 8 | 10;

export const NOTE_NAMING_OPTIONS: readonly NoteNaming[] = ['letter', 'solfege'];
export const DAILY_GOAL_OPTIONS: readonly DailyGoalQuestions[] = [0, 10, 20, 30, 50];
export const FLASHCARD_REVEAL_OPTIONS: readonly FlashcardRevealSec[] = [1, 2, 3, 5, 8, 10];

/** A named practice setup the user can reapply from the setup screen. */
export interface PracticePreset {
  id: string;
  name: string;
  clefMode: ClefMode;
  noteRange: NoteRange;
  questionCount: QuestionCount;
  answerMode: AnswerMode;
  timeLimitSec: TimeLimitSec;
  sessionMode: SessionMode;
  sessionDurationSec: SessionDurationSec;
  accidentalMode: AccidentalMode;
  keySignature: KeySignatureName;
  transposition: number;
}

export interface AppSettings {
  id: 'settings';
  language: Language;
  theme: ThemePreference;
  noteSound: NoteSound;
  noteNaming: NoteNaming;
  dailyGoalQuestions: DailyGoalQuestions;
  autoAdvance: boolean;
  /** How long a flashcard note stays visible before the answer phase. */
  flashcardRevealSec: FlashcardRevealSec;
  presets: PracticePreset[];
  defaultClef: ClefMode;
  defaultNoteRange: NoteRange;
  defaultQuestionCount: QuestionCount;
  defaultAnswerMode: AnswerMode;
  defaultTimeLimitSec: TimeLimitSec;
  defaultSessionMode: SessionMode;
  defaultSessionDurationSec: SessionDurationSec;
  defaultAccidentalMode: AccidentalMode;
  defaultKeySignature: KeySignatureName;
  defaultTransposition: number;
  soundEnabled: boolean;
  reduceMotion: boolean;
  updatedAt: string;
}

export type SessionStatus = 'completed' | 'abandoned';

export interface PracticeSession {
  id: string;
  startedAt: string;
  completedAt: string;
  clefMode: ClefMode;
  noteRange: NoteRange;
  questionCount: QuestionCount;
  answerMode: AnswerMode;
  timeLimitSec: TimeLimitSec;
  /** Added with time-attack sessions; older records are question sets. */
  sessionMode?: SessionMode;
  sessionDurationSec?: SessionDurationSec;
  /** Added with accidental support; older records are natural-note only. */
  accidentalMode?: AccidentalMode;
  /** Added with key-signature support; older records are C major. */
  keySignature?: KeySignatureName;
  /** Written-to-concert offset; older records are concert pitch. */
  transposition?: number;
  correctCount: number;
  answeredCount: number;
  /** Fraction between 0 and 1. */
  accuracy: number;
  averageResponseTimeMs: number;
  longestStreak: number;
  status: SessionStatus;
}

export interface PracticeQuestionResultRecord {
  id: string;
  sessionId: string;
  sequenceNumber: number;
  clef: Clef;
  noteLetter: NoteLetter;
  octave: number;
  /** Added with accidental support; null/undefined for older records. */
  accidental?: Accidental | null;
  staffPosition: number;
  /** Null when the per-question time limit expired before an answer. */
  userAnswer: NoteLetter | null;
  /** Added with octave answers; null/undefined for older records. */
  userAnswerOctave?: number | null;
  /** Accidental chosen by the user, when accidentals are enabled. */
  userAnswerAccidental?: Accidental | null;
  isCorrect: boolean;
  /** True when the question was scored wrong because time ran out. */
  timedOut?: boolean;
  responseTimeMs: number;
  answeredAt: string;
}

/**
 * In-progress session saved after each answer, so a reload or accidental
 * navigation does not throw the session away. Only one snapshot exists.
 */
export interface ActiveSessionSnapshot {
  id: 'active';
  sessionId: string;
  startedAt: string;
  savedAt: string;
  config: ExerciseConfig;
  results: QuestionResult[];
  question: Question | null;
  feedback: QuestionResult | null;
}

export interface ExportBundle {
  app: 'music-note-trainer';
  version: 1;
  exportedAt: string;
  settings: AppSettings;
  sessions: PracticeSession[];
  results: PracticeQuestionResultRecord[];
}
