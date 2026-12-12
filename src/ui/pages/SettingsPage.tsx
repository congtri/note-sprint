import { useRef, useState } from 'react';
import { LANGUAGES, LANGUAGE_LABELS, type Language } from '../../i18n/language';
import { useI18n } from '../../i18n/I18nContext';
import type { MessageKey, MessageVars } from '../../i18n/messages';
import { exportData, importData } from '../../storage/repository';
import {
  DAILY_GOAL_OPTIONS,
  NOTE_NAMING_OPTIONS,
  type AppSettings,
  type ExportBundle,
  type NoteNaming,
  type NoteSound,
  type ThemePreference,
} from '../../storage/types';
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

const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; labelKey: MessageKey }> = [
  { value: 'system', labelKey: 'theme.system' },
  { value: 'light', labelKey: 'theme.light' },
  { value: 'dark', labelKey: 'theme.dark' },
];

const NOTE_SOUND_OPTIONS: ReadonlyArray<{ value: NoteSound; labelKey: MessageKey }> = [
  { value: 'piano', labelKey: 'noteSound.piano' },
  { value: 'synth', labelKey: 'noteSound.synth' },
];

const NOTE_NAMING_KEYS: Record<NoteNaming, MessageKey> = {
  letter: 'noteNaming.letter',
  solfege: 'noteNaming.solfege',
};

const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

interface StatusMessage {
  key: MessageKey;
  vars?: MessageVars;
}

export function SettingsPage({
  settings,
  installAvailable,
  onInstall,
  onUpdateSettings,
  onResetData,
  onDataReplaced,
}: SettingsPageProps) {
  const { t } = useI18n();
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<ExportBundle | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [busy, setBusy] = useState<'import' | 'reset' | 'export' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultsValue: ConfigFieldsValue = {
    clefMode: settings.defaultClef,
    noteRange: settings.defaultNoteRange,
    questionCount: settings.defaultQuestionCount,
    answerMode: settings.defaultAnswerMode,
    timeLimitSec: settings.defaultTimeLimitSec,
    sessionMode: settings.defaultSessionMode,
    sessionDurationSec: settings.defaultSessionDurationSec,
    accidentalMode: settings.defaultAccidentalMode,
    keySignature: settings.defaultKeySignature,
    transposition: settings.defaultTransposition,
  };

  const handleDefaultsChange = (patch: Partial<ConfigFieldsValue>) => {
    const update: Partial<AppSettings> = {};
    if (patch.clefMode) update.defaultClef = patch.clefMode;
    if (patch.noteRange) update.defaultNoteRange = patch.noteRange;
    if (patch.questionCount) update.defaultQuestionCount = patch.questionCount;
    if (patch.answerMode) update.defaultAnswerMode = patch.answerMode;
    if (patch.timeLimitSec !== undefined) update.defaultTimeLimitSec = patch.timeLimitSec;
    if (patch.sessionMode) update.defaultSessionMode = patch.sessionMode;
    if (patch.sessionDurationSec) update.defaultSessionDurationSec = patch.sessionDurationSec;
    if (patch.accidentalMode) update.defaultAccidentalMode = patch.accidentalMode;
    if (patch.keySignature) update.defaultKeySignature = patch.keySignature;
    if (patch.transposition !== undefined) update.defaultTransposition = patch.transposition;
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
      setStatus({
        key: 'settings.exported',
        vars: { sessions: bundle.sessions.length, answers: bundle.results.length },
      });
    } catch (error) {
      console.error(error);
      setStatus({ key: 'settings.exportFailed' });
    } finally {
      setBusy(null);
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setImportErrors([]);
    setStatus(null);

    if (file.size > MAX_IMPORT_BYTES) {
      setImportErrors([t('settings.importTooLarge')]);
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setImportErrors([t('settings.importInvalidJson')]);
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
    setStatus({ key: 'settings.importDone' });
  };

  const handleReset = async () => {
    setBusy('reset');
    try {
      await onResetData();
      setStatus({ key: 'settings.resetDone' });
    } finally {
      setBusy(null);
      setConfirmReset(false);
    }
  };

  const languageChange = (language: Language) => {
    void onUpdateSettings({ language });
  };

  return (
    <section className="page">
      <header className="page-heading">
        <h1>{t('settings.title')}</h1>
        <p>{t('settings.subtitle')}</p>
      </header>

      {status && (
        <p className="alert alert-success" role="status">
          {t(status.key, status.vars)}
        </p>
      )}

      {importErrors.length > 0 && (
        <div className="alert alert-error" role="alert">
          <strong>{t('settings.importRejected')}</strong>
          <ul>
            {importErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <div className="card-heading">
          <h2>{t('settings.defaultsTitle')}</h2>
          <p>{t('settings.defaultsDesc')}</p>
        </div>
        <ExerciseConfigFields
          value={defaultsValue}
          onChange={handleDefaultsChange}
          idPrefix="settings"
        />

        <fieldset className="field defaults-extra">
          <legend>{t('settings.dailyGoal')}</legend>
          <div className="segmented">
            {DAILY_GOAL_OPTIONS.map((goal) => (
              <label
                key={goal}
                className={`segment ${settings.dailyGoalQuestions === goal ? 'is-active' : ''}`}
              >
                <input
                  type="radio"
                  name="daily-goal"
                  value={goal}
                  checked={settings.dailyGoalQuestions === goal}
                  onChange={() => void onUpdateSettings({ dailyGoalQuestions: goal })}
                />
                <span>{goal === 0 ? t('dailyGoal.off') : String(goal)}</span>
              </label>
            ))}
          </div>
          <p className="field-hint">{t('settings.dailyGoalHint')}</p>
        </fieldset>

        <label className="toggle-row">
          <span>
            <strong>{t('settings.autoAdvance')}</strong>
            <span className="toggle-hint">{t('settings.autoAdvanceHint')}</span>
          </span>
          <input
            type="checkbox"
            checked={settings.autoAdvance}
            onChange={(event) => void onUpdateSettings({ autoAdvance: event.target.checked })}
          />
        </label>
      </div>

      <div className="card">
        <div className="card-heading">
          <h2>{t('settings.appearance')}</h2>
        </div>

        <fieldset className="field">
          <legend>{t('settings.language')}</legend>
          <div className="segmented">
            {LANGUAGES.map((language) => (
              <label
                key={language}
                className={`segment ${settings.language === language ? 'is-active' : ''}`}
              >
                <input
                  type="radio"
                  name="language"
                  value={language}
                  checked={settings.language === language}
                  onChange={() => languageChange(language)}
                />
                <span>{LANGUAGE_LABELS[language]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend>{t('settings.noteNaming')}</legend>
          <div className="segmented">
            {NOTE_NAMING_OPTIONS.map((naming) => (
              <label
                key={naming}
                className={`segment ${settings.noteNaming === naming ? 'is-active' : ''}`}
              >
                <input
                  type="radio"
                  name="noteNaming"
                  value={naming}
                  checked={settings.noteNaming === naming}
                  onChange={() => void onUpdateSettings({ noteNaming: naming })}
                />
                <span>{t(NOTE_NAMING_KEYS[naming])}</span>
              </label>
            ))}
          </div>
          <p className="field-hint">{t('settings.noteNamingHint')}</p>
        </fieldset>

        <fieldset className="field">
          <legend>{t('settings.theme')}</legend>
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
                <span>{t(option.labelKey)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="toggle-row">
          <span>
            <strong>{t('settings.reduceMotion')}</strong>
            <span className="toggle-hint">{t('settings.reduceMotionHint')}</span>
          </span>
          <input
            type="checkbox"
            checked={settings.reduceMotion}
            onChange={(event) => void onUpdateSettings({ reduceMotion: event.target.checked })}
          />
        </label>
      </div>

      <div className="card">
        <div className="card-heading">
          <h2>{t('settings.soundSection')}</h2>
        </div>

        <fieldset className="field">
          <legend>{t('settings.noteSound')}</legend>
          <div className="segmented">
            {NOTE_SOUND_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={`segment ${settings.noteSound === option.value ? 'is-active' : ''}`}
              >
                <input
                  type="radio"
                  name="noteSound"
                  value={option.value}
                  checked={settings.noteSound === option.value}
                  onChange={() => void onUpdateSettings({ noteSound: option.value })}
                />
                <span>{t(option.labelKey)}</span>
              </label>
            ))}
          </div>
          <p className="field-hint">{t('settings.noteSoundHint')}</p>
        </fieldset>

        <label className="toggle-row">
          <span>
            <strong>{t('settings.sound')}</strong>
            <span className="toggle-hint">{t('settings.soundHint')}</span>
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
          <h2>{t('settings.installTitle')}</h2>
          <p>{t('settings.installDesc')}</p>
        </div>
        {installAvailable ? (
          <button type="button" className="btn btn-secondary" onClick={() => void onInstall()}>
            {t('settings.installButton')}
          </button>
        ) : (
          <div className="install-help">
            <p>{t('settings.installIos')}</p>
            <p>{t('settings.installDesktop')}</p>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-heading">
          <h2>{t('settings.dataTitle')}</h2>
          <p>{t('settings.dataDesc')}</p>
        </div>
        <div className="button-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void handleExport()}
            disabled={busy !== null}
          >
            {busy === 'export' ? t('settings.exporting') : t('settings.export')}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy !== null}
          >
            {t('settings.import')}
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
        <p className="field-hint">{t('settings.importHint')}</p>

        <hr className="divider" />

        <button
          type="button"
          className="btn btn-danger-ghost"
          onClick={() => setConfirmReset(true)}
          disabled={busy !== null}
        >
          {t('settings.reset')}
        </button>
      </div>

      <div className="card about-card">
        <h2>{t('settings.aboutTitle')}</h2>
        <p>{t('settings.aboutBody')}</p>
        <p className="field-hint">{t('settings.sampleCredit')}</p>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title={t('settings.replaceTitle')}
        message={
          pendingImport
            ? t('settings.replaceMessage', {
                sessions: pendingImport.sessions.length,
                answers: pendingImport.results.length,
              })
            : ''
        }
        confirmLabel={t('settings.replaceConfirm')}
        danger
        busy={busy === 'import'}
        onCancel={() => setPendingImport(null)}
        onConfirm={() => void confirmImport()}
      />

      <ConfirmDialog
        open={confirmReset}
        title={t('settings.resetTitle')}
        message={t('settings.resetMessage')}
        confirmLabel={t('settings.resetConfirm')}
        danger
        busy={busy === 'reset'}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => void handleReset()}
      />
    </section>
  );
}
