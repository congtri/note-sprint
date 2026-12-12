const DB_NAME = 'music-note-trainer';
const DB_VERSION = 2;

export const SETTINGS_STORE = 'settings';
export const SESSIONS_STORE = 'sessions';
export const RESULTS_STORE = 'results';
export const ACTIVE_SESSION_STORE = 'activeSession';

let databasePromise: Promise<IDBDatabase> | null = null;

export function promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

export function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed'));
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise;

  databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(SESSIONS_STORE)) {
        const sessions = db.createObjectStore(SESSIONS_STORE, { keyPath: 'id' });
        sessions.createIndex('startedAt', 'startedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(RESULTS_STORE)) {
        const results = db.createObjectStore(RESULTS_STORE, { keyPath: 'id' });
        results.createIndex('sessionId', 'sessionId', { unique: false });
        results.createIndex('answeredAt', 'answeredAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(ACTIVE_SESSION_STORE)) {
        db.createObjectStore(ACTIVE_SESSION_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      // Let a newer version take over instead of blocking it forever.
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(request.error ?? new Error('Could not open the local database.'));
    };
  });

  return databasePromise;
}
