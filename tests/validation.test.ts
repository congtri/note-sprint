import { describe, expect, it } from 'vitest';
import { createDefaultSettings } from '../src/storage/defaults';
import type { ExportBundle } from '../src/storage/types';
import {
  parseSettings,
  validateImportBundle,
  validateSession,
} from '../src/storage/validation';

function makeBundle(): ExportBundle {
  return {
    app: 'music-note-trainer',
    version: 1,
    exportedAt: '2026-05-10T08:00:00.000Z',
    settings: createDefaultSettings('2026-05-10T08:00:00.000Z'),
    sessions: [
      {
        id: 'session-1',
        startedAt: '2026-05-10T08:00:00.000Z',
        completedAt: '2026-05-10T08:02:00.000Z',
        clefMode: 'treble',
        noteRange: { min: 0, max: 8 },
        questionCount: 20,
        answerMode: 'multiple-choice',
        timeLimitSec: 0,
        correctCount: 1,
        answeredCount: 2,
        accuracy: 0.5,
        averageResponseTimeMs: 1500,
        longestStreak: 1,
        status: 'completed',
      },
    ],
    results: [
      {
        id: 'result-1',
        sessionId: 'session-1',
        sequenceNumber: 1,
        clef: 'treble',
        noteLetter: 'C',
        octave: 4,
        staffPosition: -2,
        userAnswer: 'C',
        userAnswerOctave: 4,
        isCorrect: true,
        responseTimeMs: 1200,
        answeredAt: '2026-05-10T08:00:10.000Z',
      },
    ],
  };
}

describe('import validation', () => {
  it('accepts a well-formed export', () => {
    const result = validateImportBundle(makeBundle());
    expect(result.ok).toBe(true);
    expect(result.bundle?.sessions).toHaveLength(1);
    expect(result.bundle?.results).toHaveLength(1);
  });

  it('rejects files that are not exports', () => {
    expect(validateImportBundle({ hello: 'world' }).ok).toBe(false);
    expect(validateImportBundle(null).ok).toBe(false);
    expect(validateImportBundle([]).ok).toBe(false);
  });

  it('rejects an unsupported version', () => {
    const bundle = { ...makeBundle(), version: 2 };
    const result = validateImportBundle(bundle);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/version/i);
  });

  it('rejects invalid settings', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      settings: { ...bundle.settings, theme: 'neon' },
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/theme/i);
  });

  it('accepts older exports without a language field', () => {
    const bundle = makeBundle();
    const { language: _language, ...legacySettings } = bundle.settings;
    const result = validateImportBundle({ ...bundle, settings: legacySettings });
    expect(result.ok).toBe(true);
    expect(result.bundle?.settings.language).toBe('vi');
  });

  it('accepts older exports without a note sound preference', () => {
    const bundle = makeBundle();
    const { noteSound: _noteSound, ...legacySettings } = bundle.settings;
    const result = validateImportBundle({ ...bundle, settings: legacySettings });
    expect(result.ok).toBe(true);
    expect(result.bundle?.settings.noteSound).toBe('piano');
  });

  it('accepts older exports without a time limit preference', () => {
    const bundle = makeBundle();
    const { defaultTimeLimitSec: _timeLimit, ...legacySettings } = bundle.settings;
    const result = validateImportBundle({ ...bundle, settings: legacySettings });
    expect(result.ok).toBe(true);
    expect(result.bundle?.settings.defaultTimeLimitSec).toBe(0);
  });

  it('rejects an unsupported time limit', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      settings: { ...bundle.settings, defaultTimeLimitSec: 7 },
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/defaultTimeLimitSec/i);
  });

  it('accepts a timed-out result without a user answer', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      results: [
        {
          ...bundle.results[0]!,
          userAnswer: null,
          userAnswerOctave: null,
          isCorrect: false,
          timedOut: true,
          responseTimeMs: 5000,
        },
      ],
    });
    expect(result.ok).toBe(true);
    expect(result.bundle?.results[0]?.timedOut).toBe(true);
    expect(result.bundle?.results[0]?.userAnswer).toBeNull();
  });

  it('rejects an unsupported note sound', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      settings: { ...bundle.settings, noteSound: 'organ' },
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/noteSound/i);
  });

  it('rejects an invalid answered octave', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      results: [{ ...bundle.results[0]!, userAnswerOctave: 12 }],
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/userAnswerOctave/i);
  });

  it('rejects an unsupported language', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      settings: { ...bundle.settings, language: 'fr' },
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/language/i);
  });

  it('rejects inconsistent session counts', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      sessions: [{ ...bundle.sessions[0]!, correctCount: 5, answeredCount: 2 }],
    });
    expect(result.ok).toBe(false);
    expect(validateSession({ ...bundle.sessions[0]!, correctCount: 5, answeredCount: 2 }))
      .not.toEqual([]);
  });

  it('rejects results that reference an unknown session', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      results: [{ ...bundle.results[0]!, sessionId: 'missing' }],
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/unknown sessionId/i);
  });

  it('rejects duplicate session ids', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      sessions: [bundle.sessions[0]!, bundle.sessions[0]!],
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/duplicate id/i);
  });

  it('rejects duplicate result ids', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      results: [bundle.results[0]!, bundle.results[0]!],
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/duplicate id/i);
  });

  it('rejects out-of-range staff positions', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      results: [{ ...bundle.results[0]!, staffPosition: 99 }],
    });
    expect(result.ok).toBe(false);
  });

  it('rejects malformed note letters', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      results: [{ ...bundle.results[0]!, userAnswer: 'H' }],
    });
    expect(result.ok).toBe(false);
  });

  it('accepts valid sharps and flats in results', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      results: [
        {
          ...bundle.results[0]!,
          accidental: '#',
          userAnswer: 'C',
          userAnswerAccidental: '#',
        },
      ],
    });
    expect(result.ok).toBe(true);
    expect(result.bundle?.results[0]?.accidental).toBe('#');
    expect(result.bundle?.results[0]?.userAnswerAccidental).toBe('#');
  });

  it('rejects unsupported accidentals', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      results: [{ ...bundle.results[0]!, accidental: 'x' }],
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/accidental/i);
  });

  it('rejects an unsupported accidental mode in settings', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      settings: { ...bundle.settings, defaultAccidentalMode: 'quartal' },
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/defaultAccidentalMode/i);
  });

  it('rejects an unsupported flashcard display time', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      settings: { ...bundle.settings, flashcardRevealSec: 7 },
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/flashcardRevealSec/i);
  });

  it('rejects an unsupported key signature', () => {
    const bundle = makeBundle();
    const result = validateImportBundle({
      ...bundle,
      settings: { ...bundle.settings, defaultKeySignature: 'H' },
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/defaultKeySignature/i);

    const sessionResult = validateImportBundle({
      ...bundle,
      sessions: [{ ...bundle.sessions[0]!, keySignature: 'H' }],
    });
    expect(sessionResult.ok).toBe(false);
    expect(sessionResult.errors.join(' ')).toMatch(/keySignature/i);
  });

  it('rejects an unsupported transposition', () => {
    const bundle = makeBundle();
    const settingsResult = validateImportBundle({
      ...bundle,
      settings: { ...bundle.settings, defaultTransposition: -5 },
    });
    expect(settingsResult.ok).toBe(false);
    expect(settingsResult.errors.join(' ')).toMatch(/defaultTransposition/i);

    const sessionResult = validateImportBundle({
      ...bundle,
      sessions: [{ ...bundle.sessions[0]!, transposition: 1 }],
    });
    expect(sessionResult.ok).toBe(false);
    expect(sessionResult.errors.join(' ')).toMatch(/transposition/i);
  });
});

describe('lenient stored settings parsing', () => {
  it('falls back to defaults for malformed records', () => {
    const settings = parseSettings({ theme: 'broken', soundEnabled: 'yes' });
    expect(settings.language).toBe('vi');
    expect(settings.theme).toBe('system');
    expect(settings.soundEnabled).toBe(true);
    expect(settings.flashcardRevealSec).toBe(3);
    expect(settings.id).toBe('settings');
    expect(settings.defaultQuestionCount).toBe(20);
  });

  it('keeps valid fields', () => {
    const settings = parseSettings({
      language: 'vi',
      theme: 'dark',
      defaultClef: 'bass',
      defaultNoteRange: { min: -2, max: 10 },
      defaultQuestionCount: 'unlimited',
      defaultAnswerMode: 'keyboard',
      soundEnabled: true,
      reduceMotion: true,
      flashcardRevealSec: 5,
      updatedAt: '2026-05-10T08:00:00.000Z',
    });
    expect(settings).toMatchObject({
      language: 'vi',
      theme: 'dark',
      defaultClef: 'bass',
      defaultNoteRange: { min: -2, max: 10 },
      defaultQuestionCount: 'unlimited',
      defaultAnswerMode: 'keyboard',
      soundEnabled: true,
      reduceMotion: true,
      flashcardRevealSec: 5,
    });
  });

  it('falls back for new preferences and filters malformed presets', () => {
    const settings = parseSettings({
      noteNaming: 'weird',
      dailyGoalQuestions: 17,
      autoAdvance: 'yes',
      presets: [
        {
          id: 'preset-1',
          name: 'Ledger lines',
          clefMode: 'bass',
          noteRange: { min: -2, max: 10 },
          questionCount: 20,
          answerMode: 'keyboard',
          timeLimitSec: 10,
          sessionMode: 'time-attack',
          sessionDurationSec: 60,
          accidentalMode: 'sharps',
          keySignature: 'C',
          transposition: 0,
        },
        { id: 'broken' },
      ],
    });

    expect(settings.noteNaming).toBe('letter');
    expect(settings.dailyGoalQuestions).toBe(20);
    expect(settings.autoAdvance).toBe(false);
    expect(settings.presets).toHaveLength(1);
    expect(settings.presets[0]).toMatchObject({ name: 'Ledger lines', clefMode: 'bass' });
  });

  it('accepts older exports without the new preferences', () => {
    const bundle = makeBundle();
    const {
      noteNaming: _noteNaming,
      dailyGoalQuestions: _dailyGoal,
      autoAdvance: _autoAdvance,
      presets: _presets,
      defaultKeySignature: _keySignature,
      defaultTransposition: _transposition,
      ...legacySettings
    } = bundle.settings;
    const result = validateImportBundle({ ...bundle, settings: legacySettings });
    expect(result.ok).toBe(true);
    expect(result.bundle?.settings.noteNaming).toBe('letter');
    expect(result.bundle?.settings.dailyGoalQuestions).toBe(20);
    expect(result.bundle?.settings.autoAdvance).toBe(false);
    expect(result.bundle?.settings.presets).toEqual([]);
    expect(result.bundle?.settings.defaultKeySignature).toBe('C');
    expect(result.bundle?.settings.defaultTransposition).toBe(0);
  });

  it('rejects invalid new preferences and presets', () => {
    const invalidNaming = validateImportBundle({
      ...makeBundle(),
      settings: { ...createDefaultSettings(), noteNaming: 'do-re-mi' },
    });
    expect(invalidNaming.ok).toBe(false);
    expect(invalidNaming.errors.join(' ')).toMatch(/noteNaming/i);

    const invalidGoal = validateImportBundle({
      ...makeBundle(),
      settings: { ...createDefaultSettings(), dailyGoalQuestions: 17 },
    });
    expect(invalidGoal.ok).toBe(false);
    expect(invalidGoal.errors.join(' ')).toMatch(/dailyGoalQuestions/i);

    const invalidPreset = validateImportBundle({
      ...makeBundle(),
      settings: {
        ...createDefaultSettings(),
        presets: [{ id: 'broken', name: '' }],
      },
    });
    expect(invalidPreset.ok).toBe(false);
    expect(invalidPreset.errors.join(' ')).toMatch(/presets\[0\]/i);
  });
});
