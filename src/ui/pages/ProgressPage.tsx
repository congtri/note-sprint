import { useMemo } from 'react';
import {
  calculateNoteAccuracy,
  calculateOverallStats,
  findWeakNotes,
  weakNoteTargets,
  type WeakNoteTarget,
} from '../../domain/progress';
import { useI18n } from '../../i18n/I18nContext';
import type {
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../../storage/types';

interface ProgressPageProps {
  sessions: readonly PracticeSession[];
  results: readonly PracticeQuestionResultRecord[];
  onGoPractice: () => void;
  onPracticeWeakNotes: (targets: WeakNoteTarget[]) => void;
}

function formatMs(value: number): string {
  if (value < 1000) return `${Math.round(value)} ms`;
  return `${(value / 1000).toFixed(1)} s`;
}

export function ProgressPage({
  sessions,
  results,
  onGoPractice,
  onPracticeWeakNotes,
}: ProgressPageProps) {
  const { t, tp, language } = useI18n();
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    [language],
  );

  const overall = calculateOverallStats(sessions, results);
  const byNote = calculateNoteAccuracy(results);
  const weakNotes = findWeakNotes(results);
  const recentSessions = sessions.slice(0, 10);

  const clefLabel = (clef: PracticeSession['clefMode']) =>
    clef === 'treble'
      ? t('clef.label.treble')
      : clef === 'bass'
        ? t('clef.label.bass')
        : `${t('clef.label.treble')} + ${t('clef.label.bass')}`;

  if (sessions.length === 0 && results.length === 0) {
    return (
      <section className="page">
        <header className="page-heading">
          <h1>{t('progress.title')}</h1>
          <p>{t('progress.subtitle')}</p>
        </header>
        <div className="empty-card">
          <div className="empty-icon" aria-hidden="true">
            ♪
          </div>
          <h2>{t('progress.emptyTitle')}</h2>
          <p>{t('progress.emptyDesc')}</p>
          <button type="button" className="btn btn-primary" onClick={onGoPractice}>
            {t('progress.startFirst')}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page">
      <header className="page-heading">
        <h1>{t('progress.title')}</h1>
        <p>{t('progress.subtitle')}</p>
      </header>

      <dl className="stat-grid stat-grid-large">
        <div>
          <dt>{t('progress.sessions')}</dt>
          <dd>{overall.totalSessions}</dd>
        </div>
        <div>
          <dt>{t('progress.questions')}</dt>
          <dd>{overall.totalQuestions}</dd>
        </div>
        <div>
          <dt>{t('progress.accuracy')}</dt>
          <dd>{Math.round(overall.accuracy * 100)}%</dd>
        </div>
        <div>
          <dt>{t('progress.avgResponse')}</dt>
          <dd>{formatMs(overall.averageResponseTimeMs)}</dd>
        </div>
      </dl>

      {weakNotes.length > 0 && (
        <div className="card">
          <div className="card-heading">
            <h2>{t('progress.weakTitle')}</h2>
            <p>{t('progress.weakDesc')}</p>
          </div>
          <ul className="weak-list">
            {weakNotes.map((note) => (
              <li key={`${note.clef}-${note.letter}${note.octave}`}>
                <span className="weak-note">
                  {note.letter}
                  {note.octave}
                </span>
                <span className="weak-meta">
                  {t('progress.weakMeta', {
                    clef:
                      note.clef === 'treble' ? t('clef.label.treble') : t('clef.label.bass'),
                    correct: note.correct,
                    attempts: note.attempts,
                    percent: Math.round(note.accuracy * 100),
                  })}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onPracticeWeakNotes(weakNoteTargets(weakNotes))}
          >
            {t('progress.practiceWeak')}
          </button>
        </div>
      )}

      <div className="card">
        <div className="card-heading">
          <h2>{t('progress.recentTitle')}</h2>
        </div>
        <ul className="session-list">
          {recentSessions.map((session) => (
            <li key={session.id}>
              <div>
                <p className="session-date">{dateFormatter.format(new Date(session.startedAt))}</p>
                <p className="session-detail">
                  {tp('progress.sessionDetail', session.answeredCount, {
                    clef: clefLabel(session.clefMode),
                    mode:
                      session.answerMode === 'keyboard'
                        ? t('answerMode.keyboard')
                        : t('answerMode.multipleChoice'),
                  })}
                </p>
              </div>
              <div className="session-score">
                <strong>{Math.round(session.accuracy * 100)}%</strong>
                <span>{formatMs(session.averageResponseTimeMs)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {byNote.length > 0 && (
        <details className="card note-breakdown">
          <summary>
            <span>{t('progress.accuracyByNote')}</span>
            <span className="summary-count">{tp('progress.noteCount', byNote.length)}</span>
          </summary>
          <div className="note-table" role="table" aria-label={t('progress.accuracyByNote')}>
            <div className="note-row note-row-head" role="row">
              <span role="columnheader">{t('progress.tableNote')}</span>
              <span role="columnheader">{t('progress.tableClef')}</span>
              <span role="columnheader">{t('progress.tableAttempts')}</span>
              <span role="columnheader">{t('progress.tableAccuracy')}</span>
              <span role="columnheader">{t('progress.tableAvgTime')}</span>
            </div>
            {byNote.map((note) => (
              <div
                className="note-row"
                role="row"
                key={`${note.clef}-${note.letter}${note.octave}`}
              >
                <span role="cell" className="note-name">
                  {note.letter}
                  {note.octave}
                </span>
                <span role="cell">
                  {note.clef === 'treble' ? t('clef.label.treble') : t('clef.label.bass')}
                </span>
                <span role="cell">{note.attempts}</span>
                <span role="cell">{Math.round(note.accuracy * 100)}%</span>
                <span role="cell">{formatMs(note.averageResponseTimeMs)}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
