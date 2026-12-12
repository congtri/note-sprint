import type {
  AnswerMode,
  QuestionCount,
} from '../domain/exercise';
import type { Clef, ClefMode, NoteLetter, NoteRange } from '../domain/notes';
import type { Language } from '../i18n/language';

export type ThemePreference = 'light' | 'dark' | 'system';
export type NoteSound = 'piano' | 'synth';

export interface AppSettings {
  id: 'settings';
  language: Language;
  theme: ThemePreference;
  noteSound: NoteSound;
  defaultClef: ClefMode;
  defaultNoteRange: NoteRange;
  defaultQuestionCount: QuestionCount;
  defaultAnswerMode: AnswerMode;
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
  staffPosition: number;
  userAnswer: NoteLetter;
  /** Added with octave answers; null/undefined for older records. */
  userAnswerOctave?: number | null;
  isCorrect: boolean;
  responseTimeMs: number;
  answeredAt: string;
}

export interface ExportBundle {
  app: 'music-note-trainer';
  version: 1;
  exportedAt: string;
  settings: AppSettings;
  sessions: PracticeSession[];
  results: PracticeQuestionResultRecord[];
}
