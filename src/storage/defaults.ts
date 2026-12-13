import { DEFAULT_EXERCISE_CONFIG } from '../domain/exercise';
import { DEFAULT_NOTE_RANGE } from '../domain/notes';
import type { AppSettings } from './types';

export const SETTINGS_ID = 'settings' as const;

export function createDefaultSettings(now: string = new Date().toISOString()): AppSettings {
  return {
    id: SETTINGS_ID,
    language: 'vi',
    theme: 'system',
    noteSound: 'piano',
    noteNaming: 'letter',
    dailyGoalQuestions: 20,
    autoAdvance: false,
    flashcardRevealSec: 3,
    presets: [],
    defaultClef: DEFAULT_EXERCISE_CONFIG.clefMode,
    defaultNoteRange: { ...DEFAULT_NOTE_RANGE },
    defaultQuestionCount: DEFAULT_EXERCISE_CONFIG.questionCount,
    defaultAnswerMode: DEFAULT_EXERCISE_CONFIG.answerMode,
    defaultTimeLimitSec: DEFAULT_EXERCISE_CONFIG.timeLimitSec,
    defaultSessionMode: DEFAULT_EXERCISE_CONFIG.sessionMode,
    defaultSessionDurationSec: DEFAULT_EXERCISE_CONFIG.sessionDurationSec,
    defaultAccidentalMode: DEFAULT_EXERCISE_CONFIG.accidentalMode,
    defaultKeySignature: DEFAULT_EXERCISE_CONFIG.keySignature,
    defaultTransposition: DEFAULT_EXERCISE_CONFIG.transposition,
    soundEnabled: true,
    reduceMotion: false,
    updatedAt: now,
  };
}

/** Re-export for convenience in settings-related code. */
export const DEFAULT_SETTINGS: AppSettings = createDefaultSettings();
