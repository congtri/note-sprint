import {
  calculateNoteAccuracy,
  calculateOverallStats,
  findWeakNotes,
  weakNoteTargets,
  type WeakNoteTarget,
} from '../../domain/progress';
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

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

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
  const overall = calculateOverallStats(sessions, results);
  const byNote = calculateNoteAccuracy(results);
  const weakNotes = findWeakNotes(results);
  const recentSessions = sessions.slice(0, 10);

  if (sessions.length === 0 && results.length === 0) {
    return (
      <section className="page">
        <header className="page-heading">
          <h1>Progress</h1>
          <p>Your practice history will appear here.</p>
        </header>
        <div className="empty-card">
          <div className="empty-icon" aria-hidden="true">
            ♪
          </div>
          <h2>No sessions yet</h2>
          <p>Complete a practice session to see accuracy, speed, and note-by-note results.</p>
          <button type="button" className="btn btn-primary" onClick={onGoPractice}>
            Start your first session
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page">
      <header className="page-heading">
        <h1>Progress</h1>
        <p>Everything is stored on this device. No account needed.</p>
      </header>

      <dl className="stat-grid stat-grid-large">
        <div>
          <dt>Sessions</dt>
          <dd>{overall.totalSessions}</dd>
        </div>
        <div>
          <dt>Questions</dt>
          <dd>{overall.totalQuestions}</dd>
        </div>
        <div>
          <dt>Accuracy</dt>
          <dd>{Math.round(overall.accuracy * 100)}%</dd>
        </div>
        <div>
          <dt>Avg. response</dt>
          <dd>{formatMs(overall.averageResponseTimeMs)}</dd>
        </div>
      </dl>

      {weakNotes.length > 0 && (
        <div className="card">
          <div className="card-heading">
            <h2>Weak notes</h2>
            <p>Only notes with at least 5 attempts are considered.</p>
          </div>
          <ul className="weak-list">
            {weakNotes.map((note) => (
              <li key={`${note.clef}-${note.letter}${note.octave}`}>
                <span className="weak-note">
                  {note.letter}
                  {note.octave}
                </span>
                <span className="weak-meta">
                  {note.clef === 'treble' ? 'Treble' : 'Bass'} · {note.correct}/{note.attempts}{' '}
                  correct ({Math.round(note.accuracy * 100)}%)
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onPracticeWeakNotes(weakNoteTargets(weakNotes))}
          >
            Practice weak notes
          </button>
        </div>
      )}

      <div className="card">
        <div className="card-heading">
          <h2>Recent sessions</h2>
        </div>
        <ul className="session-list">
          {recentSessions.map((session) => (
            <li key={session.id}>
              <div>
                <p className="session-date">{dateFormatter.format(new Date(session.startedAt))}</p>
                <p className="session-detail">
                  {session.answeredCount} question{session.answeredCount === 1 ? '' : 's'} ·{' '}
                  {session.clefMode === 'both'
                    ? 'Treble + bass'
                    : session.clefMode === 'treble'
                      ? 'Treble'
                      : 'Bass'}{' '}
                  · {session.answerMode === 'keyboard' ? 'Keyboard' : 'Multiple choice'}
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
            <span>Accuracy by note</span>
            <span className="summary-count">{byNote.length} notes</span>
          </summary>
          <div className="note-table" role="table" aria-label="Accuracy by note">
            <div className="note-row note-row-head" role="row">
              <span role="columnheader">Note</span>
              <span role="columnheader">Clef</span>
              <span role="columnheader">Attempts</span>
              <span role="columnheader">Accuracy</span>
              <span role="columnheader">Avg. time</span>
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
                <span role="cell">{note.clef === 'treble' ? 'Treble' : 'Bass'}</span>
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
