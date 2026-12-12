import {
  ACTIVE_SESSION_STORE,
  RESULTS_STORE,
  SESSIONS_STORE,
  SETTINGS_STORE,
  openDatabase,
  promisifyRequest,
  transactionDone,
} from './db';
import { createDefaultSettings } from './defaults';
import type {
  ActiveSessionSnapshot,
  AppSettings,
  ExportBundle,
  PracticeQuestionResultRecord,
  PracticeSession,
} from './types';
import type { ImportValidationResult } from './validation';
import {
  isResult,
  isSession,
  parseActiveSession,
  parseSettings,
  validateImportBundle,
} from './validation';

function warn(context: string, error: unknown): void {
  console.warn(`[storage] ${context}`, error);
}

export async function getSettings(): Promise<AppSettings> {
  try {
    const db = await openDatabase();
    const transaction = db.transaction(SETTINGS_STORE, 'readonly');
    const raw = await promisifyRequest(
      transaction.objectStore(SETTINGS_STORE).get('settings'),
    );
    return parseSettings(raw);
  } catch (error) {
    warn('could not read settings; using defaults', error);
    return createDefaultSettings();
  }
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const stored: AppSettings = {
    ...settings,
    id: 'settings',
    updatedAt: new Date().toISOString(),
  };
  const db = await openDatabase();
  const transaction = db.transaction(SETTINGS_STORE, 'readwrite');
  transaction.objectStore(SETTINGS_STORE).put(stored);
  await transactionDone(transaction);
  return stored;
}

/** Saves a finished session and all its per-question results atomically. */
export async function saveSession(
  session: PracticeSession,
  results: readonly PracticeQuestionResultRecord[],
): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction([SESSIONS_STORE, RESULTS_STORE], 'readwrite');
  const sessions = transaction.objectStore(SESSIONS_STORE);
  const resultStore = transaction.objectStore(RESULTS_STORE);

  sessions.put(session);
  for (const result of results) {
    resultStore.put(result);
  }
  await transactionDone(transaction);
}

export async function getSessions(): Promise<PracticeSession[]> {
  try {
    const db = await openDatabase();
    const transaction = db.transaction(SESSIONS_STORE, 'readonly');
    const raw = await promisifyRequest(transaction.objectStore(SESSIONS_STORE).getAll());
    return (raw as unknown[])
      .filter(isSession)
      .map((session) => ({
        ...session,
        timeLimitSec: session.timeLimitSec ?? 0,
        sessionMode: session.sessionMode ?? 'questions',
        sessionDurationSec: session.sessionDurationSec ?? 60,
        accidentalMode: session.accidentalMode ?? 'none',
        keySignature: session.keySignature ?? 'C',
        transposition: session.transposition ?? 0,
      }))
      .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  } catch (error) {
    warn('could not read sessions', error);
    return [];
  }
}

export async function getResults(): Promise<PracticeQuestionResultRecord[]> {
  try {
    const db = await openDatabase();
    const transaction = db.transaction(RESULTS_STORE, 'readonly');
    const raw = await promisifyRequest(transaction.objectStore(RESULTS_STORE).getAll());
    return (raw as unknown[]).filter(isResult);
  } catch (error) {
    warn('could not read results', error);
    return [];
  }
}

export async function resetAllData(): Promise<AppSettings> {
  const defaults = createDefaultSettings();
  const db = await openDatabase();
  const transaction = db.transaction(
    [SETTINGS_STORE, SESSIONS_STORE, RESULTS_STORE, ACTIVE_SESSION_STORE],
    'readwrite',
  );
  transaction.objectStore(SESSIONS_STORE).clear();
  transaction.objectStore(RESULTS_STORE).clear();
  transaction.objectStore(ACTIVE_SESSION_STORE).clear();
  transaction.objectStore(SETTINGS_STORE).clear();
  transaction.objectStore(SETTINGS_STORE).put(defaults);
  await transactionDone(transaction);
  return defaults;
}

/** Saves the in-progress session snapshot (single record). */
export async function saveActiveSession(snapshot: ActiveSessionSnapshot): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(ACTIVE_SESSION_STORE, 'readwrite');
  transaction.objectStore(ACTIVE_SESSION_STORE).put({
    ...snapshot,
    id: 'active',
    savedAt: new Date().toISOString(),
  });
  await transactionDone(transaction);
}

export async function getActiveSession(): Promise<ActiveSessionSnapshot | null> {
  try {
    const db = await openDatabase();
    const transaction = db.transaction(ACTIVE_SESSION_STORE, 'readonly');
    const raw = await promisifyRequest(
      transaction.objectStore(ACTIVE_SESSION_STORE).get('active'),
    );
    return parseActiveSession(raw);
  } catch (error) {
    warn('could not read the active session', error);
    return null;
  }
}

export async function clearActiveSession(): Promise<void> {
  try {
    const db = await openDatabase();
    const transaction = db.transaction(ACTIVE_SESSION_STORE, 'readwrite');
    transaction.objectStore(ACTIVE_SESSION_STORE).delete('active');
    await transactionDone(transaction);
  } catch (error) {
    warn('could not clear the active session', error);
  }
}

export async function exportData(): Promise<ExportBundle> {
  const [settings, sessions, results] = await Promise.all([
    getSettings(),
    getSessions(),
    getResults(),
  ]);
  return {
    app: 'music-note-trainer',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    sessions,
    results,
  };
}

/**
 * Replaces all local data with a validated import bundle. Validation runs
 * before any write so a bad file cannot erase existing progress.
 */
export async function importData(raw: unknown): Promise<ImportValidationResult> {
  const validation = validateImportBundle(raw);
  if (!validation.ok || !validation.bundle) return validation;

  const { settings, sessions, results } = validation.bundle;
  const db = await openDatabase();
  const transaction = db.transaction(
    [SETTINGS_STORE, SESSIONS_STORE, RESULTS_STORE, ACTIVE_SESSION_STORE],
    'readwrite',
  );

  transaction.objectStore(SESSIONS_STORE).clear();
  transaction.objectStore(RESULTS_STORE).clear();
  transaction.objectStore(ACTIVE_SESSION_STORE).clear();
  transaction.objectStore(SETTINGS_STORE).clear();
  transaction.objectStore(SETTINGS_STORE).put(settings);

  const sessionStore = transaction.objectStore(SESSIONS_STORE);
  for (const session of sessions) sessionStore.put(session);
  const resultStore = transaction.objectStore(RESULTS_STORE);
  for (const result of results) resultStore.put(result);

  await transactionDone(transaction);
  return validation;
}
