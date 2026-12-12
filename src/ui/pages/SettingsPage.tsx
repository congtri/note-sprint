import { useRef, useState } from 'react';
import { exportData, importData } from '../../storage/repository';
import type { AppSettings, ExportBundle, ThemePreference } from '../../storage/types';
import { validateImportBundle } from '../../storage/validation';
import { ConfirmDialog } from '../components/Dialog';
import {
  ExerciseConfigFields,
  type ConfigFieldsValue,
} from '../components/ExerciseConfigFields';

interface SettingsPageProps {
  settings: AppSettings;
  installAvailable: boolean;
  onInstall: () => Promise<void>;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onResetData: () => Promise<void>;
  onDataReplaced: () => Promise<void>;
}

const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string }> = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

export function SettingsPage({
  settings,
  installAvailable,
  onInstall,
  onUpdateSettings,
  onResetData,
  onDataReplaced,
}: SettingsPageProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<ExportBundle | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState<'import' | 'reset' | 'export' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultsValue: ConfigFieldsValue = {
    clefMode: settings.defaultClef,
    noteRange: settings.defaultNoteRange,
    questionCount: settings.defaultQuestionCount,
    answerMode: settings.defaultAnswerMode,
  };

  const handleDefaultsChange = (patch: Partial<ConfigFieldsValue>) => {
    const update: Partial<AppSettings> = {};
    if (patch.clefMode) update.defaultClef = patch.clefMode;
    if (patch.noteRange) update.defaultNoteRange = patch.noteRange;
    if (patch.questionCount) update.defaultQuestionCount = patch.questionCount;
    if (patch.answerMode) update.defaultAnswerMode = patch.answerMode;
    void onUpdateSettings(update);
  };

  const handleExport = async () => {
    setBusy('export');
    setStatus(null);
    try {
      const bundle = await exportData();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `music-note-trainer-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setStatus(
        `Exported ${bundle.sessions.length} sessions and ${bundle.results.length} answers.`,
      );
    } catch (error) {
      console.error(error);
      setStatus('Export failed. Local data was not changed.');
    } finally {
      setBusy(null);
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setImportErrors([]);
    setStatus(null);

    if (file.size > MAX_IMPORT_BYTES) {
      setImportErrors(['The file is too large to be a valid export.']);
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setImportErrors(['The selected file is not valid JSON.']);
      return;
    }

    const validation = validateImportBundle(parsed);
    if (!validation.ok || !validation.bundle) {
      setImportErrors(validation.errors);
      return;
    }
    setPendingImport(validation.bundle);
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    setBusy('import');
    const result = await importData(pendingImport);
    setBusy(null);
    setPendingImport(null);
    if (!result.ok) {
      setImportErrors(result.errors);
      return;
    }
    await onDataReplaced();
    setStatus('Import complete. Local data was replaced.');
  };

  const handleReset = async () => {
    setBusy('reset');
    try {
      await onResetData();
      setStatus('All local practice data and settings were reset.');
    } finally {
      setBusy(null);
      setConfirmReset(false);
    }
  };

  return (
    <section className="page">
      <header className="page-heading">
        <h1>Settings</h1>
        <p>Preferences and local data. Everything stays on this device.</p>
      </header>

      {status && (
        <p className="alert alert-success" role="status">
          {status}
        </p>
      )}

      {importErrors.length > 0 && (
        <div className="alert alert-error" role="alert">
          <strong>Import rejected</strong>
          <ul>
            {importErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <div className="card-heading">
          <h2>Appearance</h2>
        </div>

        <fieldset className="field">
          <legend>Theme</legend>
          <div className="segmented">
            {THEME_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={`segment ${settings.theme === option.value ? 'is-active' : ''}`}
              >
                <input
                  type="radio"
                  name="theme"
                  value={option.value}
                  checked={settings.theme === option.value}
                  onChange={() => void onUpdateSettings({ theme: option.value })}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="toggle-row">
          <span>
            <strong>Reduce motion</strong>
            <span className="toggle-hint">Turn off transitions and animations.</span>
          </span>
          <input
            type="checkbox"
            checked={settings.reduceMotion}
            onChange={(event) => void onUpdateSettings({ reduceMotion: event.target.checked })}
          />
        </label>

        <label className="toggle-row">
          <span>
            <strong>Sound feedback</strong>
            <span className="toggle-hint">Play a short tone after each answer.</span>
          </span>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(event) => void onUpdateSettings({ soundEnabled: event.target.checked })}
          />
        </label>
      </div>

      <div className="card">
        <div className="card-heading">
          <h2>Practice defaults</h2>
          <p>Used when you open the app. Starting a session also remembers its setup.</p>
        </div>
        <ExerciseConfigFields
          value={defaultsValue}
          onChange={handleDefaultsChange}
          idPrefix="settings"
        />
      </div>

      <div className="card">
        <div className="card-heading">
          <h2>Install app</h2>
          <p>Install once, then practice offline from your home screen.</p>
        </div>
        {installAvailable ? (
          <button type="button" className="btn btn-secondary" onClick={() => void onInstall()}>
            Install Music Note Trainer
          </button>
        ) : (
          <div className="install-help">
            <p>
              <strong>iPhone / iPad:</strong> open this page in Safari, tap Share, then “Add to
              Home Screen”.
            </p>
            <p>
              <strong>Desktop / Android:</strong> use the install button in the browser address
              bar if available.
            </p>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-heading">
          <h2>Practice data</h2>
          <p>Export a backup or move your history to another device.</p>
        </div>
        <div className="button-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void handleExport()}
            disabled={busy !== null}
          >
            {busy === 'export' ? 'Exporting…' : 'Export JSON'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy !== null}
          >
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              void handleFile(file);
            }}
          />
        </div>
        <p className="field-hint">
          Importing validates the file first, then replaces all local data after confirmation.
        </p>

        <hr className="divider" />

        <button
          type="button"
          className="btn btn-danger-ghost"
          onClick={() => setConfirmReset(true)}
          disabled={busy !== null}
        >
          Reset all local data
        </button>
      </div>

      <div className="card about-card">
        <h2>About</h2>
        <p>
          Music Note Trainer v1.0. Note recognition practice for treble and bass clef. Notation is
          rendered with VexFlow; practice data is stored in IndexedDB on this device.
        </p>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace all local data?"
        message={
          pendingImport
            ? `This import contains ${pendingImport.sessions.length} session${
                pendingImport.sessions.length === 1 ? '' : 's'
              } and ${pendingImport.results.length} answered question${
                pendingImport.results.length === 1 ? '' : 's'
              }. They will replace all current sessions and settings on this device.`
            : ''
        }
        confirmLabel="Replace data"
        danger
        busy={busy === 'import'}
        onCancel={() => setPendingImport(null)}
        onConfirm={() => void confirmImport()}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Reset all local data?"
        message="This permanently deletes every saved session, answer, and setting on this device. Export a backup first if you want to keep your history."
        confirmLabel="Delete everything"
        danger
        busy={busy === 'reset'}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => void handleReset()}
      />
    </section>
  );
}
