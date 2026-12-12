import { DEFAULT_EXERCISE_CONFIG } from '../domain/exercise';
import { DEFAULT_NOTE_RANGE } from '../domain/notes';
import type { AppSettings } from './types';

export const SETTINGS_ID = 'settings' as const;

export function createDefaultSettings(now: string = new Date().toISOString()): AppSettings {
  return {
    id: SETTINGS_ID,
    language: 'en',
    theme: 'system',
    noteSound: 'piano',
    defaultClef: DEFAULT_EXERCISE_CONFIG.clefMode,
    defaultNoteRange: { ...DEFAULT_NOTE_RANGE },
    defaultQuestionCount: DEFAULT_EXERCISE_CONFIG.questionCount,
    defaultAnswerMode: DEFAULT_EXERCISE_CONFIG.answerMode,
    soundEnabled: false,
    reduceMotion: false,
    updatedAt: now,
  };
}

/** Re-export for convenience in settings-related code. */
export const DEFAULT_SETTINGS: AppSettings = createDefaultSettings();
