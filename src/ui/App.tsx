import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ExerciseConfig } from '../domain/exercise';
import { I18nProvider } from '../i18n/I18nContext';
import { translate, type MessageKey } from '../i18n/messages';
import type { WeakNoteTarget } from '../domain/progress';
import { createDefaultSettings } from '../storage/defaults';
import {
  getResults,
  getSessions,
  getSettings,
  resetAllData,
  saveSession,
  saveSettings,
} from '../storage/repository';
import type {
  AppSettings,
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../storage/types';
import { UpdatePrompt } from '../pwa/UpdatePrompt';
import { useResolvedTheme } from './hooks/useResolvedTheme';
import { PracticePage } from './pages/PracticePage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';

type Route = 'practice' | 'progress' | 'settings';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: ReadonlyArray<{ id: Route; labelKey: MessageKey }> = [
  { id: 'practice', labelKey: 'nav.practice' },
  { id: 'progress', labelKey: 'nav.progress' },
  { id: 'settings', labelKey: 'nav.settings' },
];

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => createDefaultSettings());
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [results, setResults] = useState<PracticeQuestionResultRecord[]>([]);
  const [route, setRoute] = useState<Route>('practice');
  const [loaded, setLoaded] = useState(false);
  const [weakTargets, setWeakTargets] = useState<WeakNoteTarget[] | null>(null);
  const [practiceActive, setPracticeActive] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches,
  );

  const theme = useResolvedTheme(settings.theme, settings.reduceMotion);

  const t = useCallback(
    (key: MessageKey) => translate(settings.language, key),
    [settings.language],
  );

  useEffect(() => {
    document.documentElement.lang = settings.language;
    document.title = translate(settings.language, 'app.documentTitle');
  }, [settings.language]);

  const loadHistory = useCallback(async () => {
    const [nextSessions, nextResults] = await Promise.all([getSessions(), getResults()]);
    setSessions(nextSessions);
    setResults(nextResults);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [storedSettings, nextSessions, nextResults] = await Promise.all([
        getSettings(),
        getSessions(),
        getResults(),
      ]);
      if (cancelled) return;
      setSettings(storedSettings);
      setSessions(nextSessions);
      setResults(nextResults);
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setStandalone(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const next = await saveSettings({ ...settings, ...patch });
      setSettings(next);
    },
    [settings],
  );

  const rememberConfig = useCallback(
    (config: Pick<ExerciseConfig, 'clefMode' | 'noteRange' | 'questionCount' | 'answerMode'>) => {
      void updateSettings({
        defaultClef: config.clefMode,
        defaultNoteRange: config.noteRange,
        defaultQuestionCount: config.questionCount,
        defaultAnswerMode: config.answerMode,
      });
    },
    [updateSettings],
  );

  const handleSaveSession = useCallback(
    async (session: PracticeSession, sessionResults: PracticeQuestionResultRecord[]) => {
      await saveSession(session, sessionResults);
      await loadHistory();
    },
    [loadHistory],
  );

  const handleResetData = useCallback(async () => {
    const defaults = await resetAllData();
    setSettings(defaults);
    setSessions([]);
    setResults([]);
    setWeakTargets(null);
  }, []);

  const handleDataReplaced = useCallback(async () => {
    const [storedSettings] = await Promise.all([getSettings(), loadHistory()]);
    setSettings(storedSettings);
    setWeakTargets(null);
  }, [loadHistory]);

  const handleInstall = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const handlePracticeWeakNotes = useCallback((targets: WeakNoteTarget[]) => {
    setWeakTargets(targets);
    setRoute('practice');
  }, []);

  const installAvailable = useMemo(
    () => installPrompt !== null && !standalone,
    [installPrompt, standalone],
  );

  if (!loaded) {
    return (
      <div className="app-loading" role="status">
        {t('app.loading')}
      </div>
    );
  }

  return (
    <I18nProvider language={settings.language}>
      <a className="skip-link" href="#main">
        {t('nav.skipToContent')}
      </a>
      <div className="app-shell">
        <header className="app-header">
          <div className="app-header-inner">
            <button
              type="button"
              className="brand"
              onClick={() => setRoute('practice')}
              aria-label={t('app.brandHome')}
            >
              <span className="brand-mark" aria-hidden="true">
                ♪
              </span>
              <span className="brand-name">Music Note Trainer</span>
            </button>

            <nav className="app-nav" aria-label={t('nav.main')}>
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-button ${route === item.id ? 'is-active' : ''}`}
                  aria-current={route === item.id ? 'page' : undefined}
                  disabled={practiceActive && item.id !== 'practice'}
                  title={
                    practiceActive && item.id !== 'practice'
                      ? t('nav.sessionActiveHint')
                      : undefined
                  }
                  onClick={() => setRoute(item.id)}
                >
                  {t(item.labelKey)}
                </button>
              ))}
            </nav>
          </div>
        </header>

        <UpdatePrompt />

        <main id="main" className="app-main" tabIndex={-1}>
          {route === 'practice' && (
            <PracticePage
              settings={settings}
              sessions={sessions}
              results={results}
              weakTargets={weakTargets}
              theme={theme}
              onRememberConfig={rememberConfig}
              onSaveSession={handleSaveSession}
              onClearWeakTargets={() => setWeakTargets(null)}
              onViewProgress={() => setRoute('progress')}
              onSessionActiveChange={setPracticeActive}
            />
          )}
          {route === 'progress' && (
            <ProgressPage
              sessions={sessions}
              results={results}
              onGoPractice={() => setRoute('practice')}
              onPracticeWeakNotes={handlePracticeWeakNotes}
            />
          )}
          {route === 'settings' && (
            <SettingsPage
              settings={settings}
              installAvailable={installAvailable}
              onInstall={handleInstall}
              onUpdateSettings={updateSettings}
              onResetData={handleResetData}
              onDataReplaced={handleDataReplaced}
            />
          )}
        </main>
      </div>
    </I18nProvider>
  );
}
