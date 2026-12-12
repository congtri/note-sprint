import { useMemo } from 'react';
import {
  calculateDailyTrend,
  calculateNoteAccuracy,
  calculateOverallStats,
  calculatePersonalBests,
  calculatePracticeStreak,
  calculateReviewNotes,
  findWeakNotes,
  weakNoteTargets,
  type WeakNoteTarget,
} from '../../domain/progress';
import { useI18n } from '../../i18n/I18nContext';
import type {
  NoteNaming,
  PracticeQuestionResultRecord,
  PracticeSession,
} from '../../storage/types';
import { TrendChart } from '../components/TrendChart';
import { noteLabel, keySignatureLabel, transpositionLabel } from '../noteLabels';

interface ProgressPageProps {
  sessions: readonly PracticeSession[];
  results: readonly PracticeQuestionResultRecord[];
  noteNaming: NoteNaming;
  onGoPractice: () => void;
  onPracticeTargets: (targets: WeakNoteTarget[]) => void;
}

function formatMs(value: number): string {
  if (value < 1000) return `${Math.round(value)} ms`;
  return `${(value / 1000).toFixed(1)} s`;
}

export function ProgressPage({
  sessions,
  results,
  noteNaming,
  onGoPractice,
  onPracticeTargets,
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
  const bestDateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', {
        dateStyle: 'medium',
      }),
    [language],
  );

  const overall = calculateOverallStats(sessions, results);
  const byNote = calculateNoteAccuracy(results);
  const weakNotes = findWeakNotes(results);
  const recentSessions = sessions.slice(0, 10);
  const trend = calculateDailyTrend(sessions, results, 14);
  const streak = calculatePracticeStreak(sessions);
  const bests = calculatePersonalBests(sessions, results);
  const dueNotes = calculateReviewNotes(results);
  const label = (note: { letter: PracticeQuestionResultRecord['noteLetter']; octave: number }) =>
    noteLabel(note, noteNaming);

  const clefLabel = (clef: PracticeSession['clefMode']) =>
    clef === 'treble'
      ? t('clef.label.treble')
      : clef === 'bass'
        ? t('clef.label.bass')
        : `${t('clef.label.treble')} + ${t('clef.label.bass')}`;
  const noteClefLabel = (clef: PracticeQuestionResultRecord['clef']) =>
    clef === 'treble' ? t('clef.label.treble') : t('clef.label.bass');

  const hasBests =
    bests.bestAccuracy ||
    bests.fastestAverage ||
    bests.longestStreak ||
    bests.fastestAnswer;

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

      <dl className="stat-grid stat-grid-large glass-secondary">
        <div>
          <dt>{t('progress.accuracy')}</dt>
          <dd>{Math.round(overall.accuracy * 100)}%</dd>
        </div>
        <div>
          <dt>{t('progress.avgResponse')}</dt>
          <dd>{formatMs(overall.averageResponseTimeMs)}</dd>
        </div>
        <div>
          <dt>{t('progress.questions')}</dt>
          <dd>{overall.totalQuestions}</dd>
        </div>
        <div>
          <dt>{t('progress.sessions')}</dt>
          <dd>{overall.totalSessions}</dd>
        </div>
      </dl>

      {hasBests && (
        <div className="card">
          <div className="card-heading">
            <h2>{t('progress.bestTitle')}</h2>
            <p>{t('progress.bestDesc')}</p>
          </div>
          <dl className="best-grid">
            {bests.bestAccuracy && (
              <div>
                <dt>{t('progress.bestAccuracy')}</dt>
                <dd>{Math.round(bests.bestAccuracy.value * 100)}%</dd>
                <span>
                  {t('progress.bestAccuracyDetail', {
                    percent: Math.round(bests.bestAccuracy.value * 100),
                    count: bests.bestAccuracy.answeredCount,
                  })}
                </span>
              </div>
            )}
            {bests.fastestAverage && (
              <div>
                <dt>{t('progress.bestSpeed')}</dt>
                <dd>{formatMs(bests.fastestAverage.value)}</dd>
                <span>
                  {t('progress.bestSpeedDetail', {
                    time: formatMs(bests.fastestAverage.value),
                    count: bests.fastestAverage.answeredCount,
                  })}
                </span>
              </div>
            )}
            {bests.longestStreak && (
              <div>
                <dt>{t('progress.bestStreak')}</dt>
                <dd>{bests.longestStreak.value}</dd>
                <span>
                  {t('progress.bestStreakDetail', {
                    count: bests.longestStreak.value,
                  })}
                </span>
              </div>
            )}
            {bests.fastestAnswer && (
              <div>
                <dt>{t('progress.bestAnswer')}</dt>
                <dd>{formatMs(bests.fastestAnswer.responseTimeMs)}</dd>
                <span>
                  {t('progress.bestAnswerDetail', {
                    note: label(bests.fastestAnswer),
                    date: bestDateFormatter.format(
                      new Date(bests.fastestAnswer.answeredAt),
                    ),
                  })}
                </span>
              </div>
            )}
          </dl>
        </div>
      )}

      <div className="card">
        <div className="card-heading card-heading-inline">
          <div>
            <h2>{t('progress.trendTitle')}</h2>
            <p>{t('progress.trendDesc')}</p>
          </div>
          <span className="trend-streak">
            {tp('progress.streakValue', streak.current)}
            <span>{t('progress.streakHint')}</span>
          </span>
        </div>
        {results.length > 0 ? (
          <>
            <TrendChart
              points={trend}
              language={language}
              ariaLabel={t('progress.trendAria')}
            />
            <div className="trend-legend">
              <span>
                <i className="legend-bar" aria-hidden="true" />
                {t('progress.trendLegendQuestions')}
              </span>
              <span>
                <i className="legend-line" aria-hidden="true" />
                {t('progress.trendLegendAccuracy')}
              </span>
            </div>
          </>
        ) : (
          <p className="field-hint">{t('progress.trendEmpty')}</p>
        )}
      </div>

      {dueNotes.length > 0 && (
        <div className="card glass-secondary">
          <div className="card-heading">
            <h2>{t('progress.dueTitle')}</h2>
            <p>{t('progress.dueDesc')}</p>
          </div>
          <ul className="weak-list">
            {dueNotes.map((note) => (
              <li key={`due-${note.clef}-${note.letter}${note.octave}`}>
                <span className="weak-note">{label(note)}</span>
                <span className="weak-meta">
                  {t('progress.dueMeta', {
                    clef: noteClefLabel(note.clef),
                    percent: Math.round(note.accuracy * 100),
                    days: note.daysSince,
                  })}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onPracticeTargets(weakNoteTargets(dueNotes))}
          >
            {t('progress.reviewDue')}
          </button>
        </div>
      )}

      {weakNotes.length > 0 && (
        <div className="card glass-secondary">
          <div className="card-heading">
            <h2>{t('progress.weakTitle')}</h2>
            <p>{t('progress.weakDesc')}</p>
          </div>
          <ul className="weak-list">
            {weakNotes.map((note) => (
              <li key={`${note.clef}-${note.letter}${note.octave}`}>
                <span className="weak-note">{label(note)}</span>
                <span className="weak-meta">
                  {t('progress.weakMeta', {
                    clef: noteClefLabel(note.clef),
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
            onClick={() => onPracticeTargets(weakNoteTargets(weakNotes))}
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
                        : session.answerMode === 'listening'
                          ? t('answerMode.listening')
                          : t('answerMode.multipleChoice'),
                  })}
                  {session.keySignature && session.keySignature !== 'C'
                    ? ` · ${keySignatureLabel(session.keySignature, t)}`
                    : ''}
                  {session.transposition
                    ? ` · ${transpositionLabel(session.transposition, t) ?? ''}`
                    : ''}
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
          <p className="field-hint note-drill-hint">{t('progress.drillHint')}</p>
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
                  <button
                    type="button"
                    className="note-practice"
                    onClick={() => onPracticeTargets(weakNoteTargets([note]))}
                    aria-label={t('progress.practiceOne', { note: label(note) })}
                  >
                    {label(note)}
                  </button>
                </span>
                <span role="cell">{noteClefLabel(note.clef)}</span>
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
