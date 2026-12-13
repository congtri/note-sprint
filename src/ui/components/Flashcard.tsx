import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  createQuestionGenerator,
  type ExerciseConfig,
  type Question,
} from '../../domain/exercise';
import { formatNote, notesEqual, type Note } from '../../domain/notes';
import { useI18n } from '../../i18n/I18nContext';
import {
  FLASHCARD_REVEAL_OPTIONS,
  type FlashcardRevealSec,
  type NoteNaming,
} from '../../storage/types';
import { noteLabel } from '../noteLabels';
import { playFeedbackSound } from '../sound';
import { Staff } from './Staff';

interface FlashcardProps {
  config: ExerciseConfig;
  noteNaming: NoteNaming;
  soundEnabled: boolean;
  theme: 'light' | 'dark';
  revealSec: FlashcardRevealSec;
  mobileNav: boolean;
  onRevealSecChange: (seconds: FlashcardRevealSec) => void;
  onQuit: () => void;
}

type FlashcardPhase = 'memorize' | 'answer' | 'feedback';

/**
 * Flashcard study page: a note appears on the staff for a configurable time,
 * then the staff hides and the learner picks the note name from the answer
 * choices. It is not a scored session.
 */
export function Flashcard({
  config,
  noteNaming,
  soundEnabled,
  theme,
  revealSec,
  mobileNav,
  onRevealSecChange,
  onQuit,
}: FlashcardProps) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [generator] = useState(() =>
    createQuestionGenerator(
      { ...config, sessionMode: 'questions', targets: undefined },
      Math.random,
    ),
  );
  const [question, setQuestion] = useState<Question | null>(null);
  const [phase, setPhase] = useState<FlashcardPhase>('memorize');
  const [selected, setSelected] = useState<Note | null>(null);
  const [remainingMs, setRemainingMs] = useState(revealSec * 1000);

  useEffect(() => {
    setQuestion(generator.next());
    setSelected(null);
    setPhase('memorize');
  }, [generator, index]);

  useEffect(() => {
    if (phase !== 'memorize') return;
    const duration = revealSec * 1000;
    const deadline = Date.now() + duration;
    setRemainingMs(duration);
    const timer = window.setInterval(() => {
      const left = deadline - Date.now();
      if (left <= 0) {
        window.clearInterval(timer);
        setRemainingMs(0);
        setPhase('answer');
        return;
      }
      setRemainingMs(left);
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase, revealSec, index]);

  if (!question) return null;

  const answer = noteLabel(question.note, noteNaming);
  const clef =
    question.clef === 'treble' ? t('clef.label.treble') : t('clef.label.bass');
  const correct = selected !== null && notesEqual(selected, question.note);
  const secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const sessionHeaderTarget =
    typeof document === 'undefined'
      ? null
      : document.getElementById('practice-session-header');

  const answerButtonClass = (choice: Note) => {
    if (phase !== 'feedback') return 'answer-button';
    if (notesEqual(choice, question.note)) return 'answer-button is-correct';
    if (selected && notesEqual(choice, selected)) return 'answer-button is-wrong';
    return 'answer-button is-dimmed';
  };

  const handlePick = (note: Note) => {
    if (phase !== 'answer') return;
    setSelected(note);
    setPhase('feedback');
    playFeedbackSound(notesEqual(note, question.note), soundEnabled);
  };

  return (
    <section className="page practice-page flashcard-page">
      <div className="session-bar glass-secondary">
        <div className="session-meta">
          <span className="session-count">
            {t('flashcards.cardCount', { count: index + 1 })}
          </span>
          <span className="session-clef">{clef}</span>
        </div>
        <div className="session-actions">
          <button type="button" className="btn btn-ghost btn-small" onClick={onQuit}>
            {t('session.quit')}
          </button>
        </div>
      </div>

      {mobileNav &&
        sessionHeaderTarget &&
        createPortal(
          <div className="practice-session-header-content">
            <span className="practice-session-progress" aria-hidden="true" />
            <span className="practice-session-count">
              {t('flashcards.cardCount', { count: index + 1 })}
            </span>
            <button type="button" className="btn btn-ghost btn-small" onClick={onQuit}>
              {t('session.quit')}
            </button>
          </div>,
          sessionHeaderTarget,
        )}

      <div className="flashcard-toolbar">
        <p className="flashcard-instructions">{t('flashcards.instructions')}</p>
        <label className="flashcard-duration">
          <span>{t('flashcards.revealTime')}</span>
          <select
            value={revealSec}
            aria-label={t('flashcards.revealTime')}
            onChange={(event) =>
              onRevealSecChange(Number(event.target.value) as FlashcardRevealSec)
            }
          >
            {FLASHCARD_REVEAL_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}s
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="staff-card">
        {phase === 'answer' ? (
          <div className="flashcard-covered">
            <span className="flashcard-cover-mark" aria-hidden="true">
              ?
            </span>
            <span className="field-hint">{t('flashcards.hiddenPrompt')}</span>
          </div>
        ) : (
          <>
            <Staff
              clef={question.clef}
              note={question.note}
              theme={theme}
              keySignature={config.keySignature}
            />
            {phase === 'memorize' && (
              <p
                className="flashcard-countdown"
                role="timer"
                aria-label={t('flashcards.hideCountdown', { seconds: secondsLeft })}
              >
                {t('flashcards.hideCountdown', { seconds: secondsLeft })}
              </p>
            )}
          </>
        )}
      </div>

      {phase !== 'memorize' && (
        <div className="answer-area">
          <h2
            className={`question-heading ${phase === 'feedback' ? (correct ? 'is-correct' : 'is-wrong') : ''}`}
            aria-live={phase === 'answer' ? 'polite' : undefined}
          >
            {phase === 'feedback' ? (
              <>
                <span className="answer-explanation">
                  {correct ? t('session.correct') : t('session.wrong')}
                  {', '}
                  {t('session.correctAnswerLabel')}
                </span>
                <span>{answer}</span>
              </>
            ) : (
              t('flashcards.answerPrompt')
            )}
          </h2>

          <div
            className="answer-grid answer-grid-choice"
            role="group"
            aria-label={t('session.answerChoices')}
          >
            {question.choices.map((choice) => {
              const choiceLabel = noteLabel(choice, noteNaming);
              return (
                <button
                  key={formatNote(choice)}
                  type="button"
                  className={answerButtonClass(choice)}
                  onClick={() => handlePick(choice)}
                  disabled={phase === 'feedback'}
                  aria-label={t('session.answerOption', { letter: choiceLabel })}
                >
                  {choiceLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {phase === 'feedback' && (
        <div className="next-row">
          <button
            type="button"
            className="btn btn-primary btn-large"
            onClick={() => setIndex((current) => current + 1)}
            autoFocus
          >
            {t('flashcards.next')}
          </button>
        </div>
      )}
    </section>
  );
}
