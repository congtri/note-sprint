import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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

function initialRoute(): Route {
  if (typeof window === 'undefined') return 'practice';
  const page = new URLSearchParams(window.location.search).get('page');
  return page === 'progress' || page === 'settings' ? page : 'practice';
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: ReadonlyArray<{ id: Route; labelKey: MessageKey }> = [
  { id: 'practice', labelKey: 'nav.practice' },
  { id: 'progress', labelKey: 'nav.progress' },
  { id: 'settings', labelKey: 'nav.settings' },
];

function NavIcon({ id }: { id: Route }) {
  if (id === 'practice') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="8" cy="18" r="4" />
        <path d="M12 18V2l7 4" />
      </svg>
    );
  }

  if (id === 'progress') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M3 3v18h18" />
        <path d="M18 17V9" />
        <path d="M13 17V5" />
        <path d="M8 17v-3" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <line x1="21" x2="14" y1="4" y2="4" />
      <line x1="10" x2="3" y1="4" y2="4" />
      <line x1="21" x2="12" y1="12" y2="12" />
      <line x1="8" x2="3" y1="12" y2="12" />
      <line x1="21" x2="16" y1="20" y2="20" />
      <line x1="12" x2="3" y1="20" y2="20" />
      <line x1="14" x2="14" y1="2" y2="6" />
      <line x1="8" x2="8" y1="10" y2="14" />
      <line x1="16" x2="16" y1="18" y2="22" />
    </svg>
  );
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => createDefaultSettings());
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [results, setResults] = useState<PracticeQuestionResultRecord[]>([]);
  const [route, setRoute] = useState<Route>(initialRoute);
  const [loaded, setLoaded] = useState(false);
  const [focusTargets, setFocusTargets] = useState<WeakNoteTarget[] | null>(null);
  const [practiceActive, setPracticeActive] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches,
  );

  const navRef = useRef<HTMLElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const [navIndicator, setNavIndicator] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const [navIndicatorReady, setNavIndicatorReady] = useState(false);

  // Track the active destination so the highlight pill can slide between tabs.
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const measure = () => {
      const active = nav.querySelector<HTMLElement>('.nav-button.is-active');
      if (!active) {
        setNavIndicator(null);
        return;
      }
      const navRect = nav.getBoundingClientRect();
      const rect = active.getBoundingClientRect();
      setNavIndicator({
        x: rect.left - navRect.left - nav.clientLeft,
        y: rect.top - navRect.top - nav.clientTop,
        width: rect.width,
        height: rect.height,
      });
    };

    measure();
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(nav);
    window.addEventListener('resize', measure);
    const frame = window.requestAnimationFrame(() => setNavIndicatorReady(true));
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      window.cancelAnimationFrame(frame);
    };
  }, [route, loaded, practiceActive, settings.language]);

  // The header is fixed so it never scrolls with the page; expose its measured
  // height to CSS so the shell can reserve exactly that much space.
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const apply = () => {
      const height = header.getBoundingClientRect().height;
      document.documentElement.style.setProperty('--app-header-height', `${height}px`);
    };

    apply();
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(apply) : null;
    observer?.observe(header);
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', apply);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', apply);
    };
  }, [loaded]);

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
    (
      config: Pick<
        ExerciseConfig,
        | 'clefMode'
        | 'noteRange'
        | 'questionCount'
        | 'answerMode'
        | 'timeLimitSec'
        | 'sessionMode'
        | 'sessionDurationSec'
        | 'accidentalMode'
        | 'keySignature'
        | 'transposition'
      >,
    ) => {
      void updateSettings({
        defaultClef: config.clefMode,
        defaultNoteRange: config.noteRange,
        defaultQuestionCount: config.questionCount,
        defaultAnswerMode: config.answerMode,
        defaultTimeLimitSec: config.timeLimitSec,
        defaultSessionMode: config.sessionMode,
        defaultSessionDurationSec: config.sessionDurationSec,
        defaultAccidentalMode: config.accidentalMode,
        defaultKeySignature: config.keySignature,
        defaultTransposition: config.transposition,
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
    setFocusTargets(null);
  }, []);

  const handleDataReplaced = useCallback(async () => {
    const [storedSettings] = await Promise.all([getSettings(), loadHistory()]);
    setSettings(storedSettings);
    setFocusTargets(null);
  }, [loadHistory]);

  const handleInstall = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const handlePracticeTargets = useCallback((targets: WeakNoteTarget[]) => {
    setFocusTargets(targets);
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
        <header className="app-header" ref={headerRef}>
          <div className="app-header-inner">
            <button
              type="button"
              className="brand"
              onClick={() => setRoute('practice')}
              aria-label={t('app.brandHome')}
            >
              <span className="brand-mark" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  focusable="false"
                >
                  <circle cx="8" cy="18" r="4" />
                  <path d="M12 18V2l7 4" />
                </svg>
              </span>
              <span className="brand-name">Music Note Trainer</span>
            </button>

            <nav className="app-nav" aria-label={t('nav.main')} ref={navRef}>
              {navIndicator && (
                <span
                  className={`app-nav-indicator${navIndicatorReady ? ' is-ready' : ''}`}
                  aria-hidden="true"
                  style={{
                    width: navIndicator.width,
                    height: navIndicator.height,
                    transform: `translate3d(${navIndicator.x}px, ${navIndicator.y}px, 0)`,
                  }}
                />
              )}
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
                  <NavIcon id={item.id} />
                  <span>{t(item.labelKey)}</span>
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
              focusTargets={focusTargets}
              theme={theme}
              onRememberConfig={rememberConfig}
              onSaveSession={handleSaveSession}
              onUpdateSettings={updateSettings}
              onClearFocus={() => setFocusTargets(null)}
              onViewProgress={() => setRoute('progress')}
              onSessionActiveChange={setPracticeActive}
            />
          )}
          {route === 'progress' && (
            <ProgressPage
              sessions={sessions}
              results={results}
              noteNaming={settings.noteNaming}
              onGoPractice={() => setRoute('practice')}
              onPracticeTargets={handlePracticeTargets}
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
