import { beforeEach, describe, expect, it } from 'vitest';
import {
  exportData,
  getResults,
  getSessions,
  getSettings,
  importData,
  resetAllData,
  saveSession,
  saveSettings,
} from '../src/storage/repository';
import { createDefaultSettings } from '../src/storage/defaults';
import type {
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../src/storage/types';

function makeSession(id: string, startedAt: string): PracticeSession {
  return {
    id,
    startedAt,
    completedAt: startedAt,
    clefMode: 'treble',
    noteRange: { min: 0, max: 8 },
    questionCount: 10,
    answerMode: 'multiple-choice',
    timeLimitSec: 0,
    correctCount: 1,
    answeredCount: 1,
    accuracy: 1,
    averageResponseTimeMs: 900,
    longestStreak: 1,
    status: 'completed',
  };
}

function makeResult(id: string, sessionId: string): PracticeQuestionResultRecord {
  return {
    id,
    sessionId,
    sequenceNumber: 1,
    clef: 'treble',
    noteLetter: 'E',
    octave: 4,
    staffPosition: 0,
    userAnswer: 'E',
    isCorrect: true,
    responseTimeMs: 900,
    answeredAt: '2026-05-10T08:00:00.000Z',
  };
}

beforeEach(async () => {
  await resetAllData();
});

describe('settings persistence', () => {
  it('returns defaults when nothing is stored', async () => {
    const settings = await getSettings();
    expect(settings.defaultClef).toBe('treble');
    expect(settings.theme).toBe('system');
    expect(settings.language).toBe('vi');
    expect(settings.noteSound).toBe('piano');
  });

  it('persists the Vietnamese language preference', async () => {
    const initial = await getSettings();
    await saveSettings({ ...initial, language: 'vi' });
    expect((await getSettings()).language).toBe('vi');
  });

  it('persists the note sound choice', async () => {
    const initial = await getSettings();
    await saveSettings({ ...initial, noteSound: 'synth' });
    expect((await getSettings()).noteSound).toBe('synth');
  });

  it('persists changes with an updated timestamp', async () => {
    const initial = await getSettings();
    const saved = await saveSettings({ ...initial, theme: 'dark', soundEnabled: true });
    expect(saved.theme).toBe('dark');
    expect(Date.parse(saved.updatedAt)).toBeGreaterThanOrEqual(Date.parse(initial.updatedAt));

    const loaded = await getSettings();
    expect(loaded.theme).toBe('dark');
    expect(loaded.soundEnabled).toBe(true);
  });
});

describe('session persistence', () => {
  it('saves sessions and question results together', async () => {
    await saveSession(makeSession('session-a', '2026-05-10T08:00:00.000Z'), [
      makeResult('result-a', 'session-a'),
    ]);

    const sessions = await getSessions();
    const results = await getResults();
    expect(sessions.map((session) => session.id)).toEqual(['session-a']);
    expect(results.map((result) => result.sessionId)).toEqual(['session-a']);
  });

  it('sorts sessions newest first', async () => {
    await saveSession(makeSession('older', '2026-05-01T08:00:00.000Z'), []);
    await saveSession(makeSession('newer', '2026-05-10T08:00:00.000Z'), []);

    const sessions = await getSessions();
    expect(sessions.map((session) => session.id)).toEqual(['newer', 'older']);
  });

  it('resets all data back to defaults', async () => {
    await saveSession(makeSession('session-a', '2026-05-10T08:00:00.000Z'), [
      makeResult('result-a', 'session-a'),
    ]);
    const defaults = await resetAllData();

    expect(defaults).toEqual(createDefaultSettings(defaults.updatedAt));
    expect(await getSessions()).toEqual([]);
    expect(await getResults()).toEqual([]);
  });
});

describe('export and import', () => {
  it('exports the current settings and history', async () => {
    await saveSession(makeSession('session-a', '2026-05-10T08:00:00.000Z'), [
      makeResult('result-a', 'session-a'),
    ]);
    const bundle = await exportData();
    expect(bundle.app).toBe('music-note-trainer');
    expect(bundle.sessions).toHaveLength(1);
    expect(bundle.results).toHaveLength(1);
    expect(bundle.settings.id).toBe('settings');
  });

  it('replaces data only when the bundle is valid', async () => {
    await saveSession(makeSession('existing', '2026-05-10T08:00:00.000Z'), [
      makeResult('existing-result', 'existing'),
    ]);

    const invalid = await importData({ app: 'nope' });
    expect(invalid.ok).toBe(false);
    expect(await getSessions()).toHaveLength(1);

    const bundle = await exportData();
    const replacement = {
      ...bundle,
      sessions: [makeSession('replacement', '2026-05-11T08:00:00.000Z')],
      results: [makeResult('replacement-result', 'replacement')],
    };
    const valid = await importData(replacement);
    expect(valid.ok).toBe(true);

    const sessions = await getSessions();
    expect(sessions.map((session) => session.id)).toEqual(['replacement']);
    const results = await getResults();
    expect(results.map((result) => result.id)).toEqual(['replacement-result']);
  });
});
