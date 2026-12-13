import { useEffect, useState } from 'react';
import {
  createQuestionGenerator,
  type ExerciseConfig,
  type Question,
} from '../../domain/exercise';
import { transposeNote } from '../../domain/notes';
import { useI18n } from '../../i18n/I18nContext';
import type { NoteNaming, NoteSound } from '../../storage/types';
import { noteLabel } from '../noteLabels';
import { playPianoNote } from '../sound';
import { Dialog } from './Dialog';
import { Staff } from './Staff';

interface FlashcardProps {
  open: boolean;
  config: ExerciseConfig;
  noteNaming: NoteNaming;
  noteSound: NoteSound;
  soundEnabled: boolean;
  theme: 'light' | 'dark';
  onClose: () => void;
}

/**
 * Flashcard study tool: shows a note on the staff, lets the learner guess the
 * name, then flips the card to reveal the answer. It is not a scored session.
 */
export function Flashcard({
  open,
  config,
  noteNaming,
  noteSound,
  soundEnabled,
  theme,
  onClose,
}: FlashcardProps) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [question, setQuestion] = useState<Question | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const generator = createQuestionGenerator(
      { ...config, sessionMode: 'questions', targets: undefined },
      Math.random,
    );
    setQuestion(generator.next());
    setRevealed(false);
  }, [open, index, config]);

  if (!open || !question) return null;

  const answer = noteLabel(question.note, noteNaming);
  const clef =
    question.clef === 'treble' ? t('clef.label.treble') : t('clef.label.bass');

  const handleNext = () => setIndex((current) => current + 1);
  const handlePlay = () =>
    playPianoNote(transposeNote(question.note, config.transposition), noteSound);

  return (
    <Dialog open={open} title={t('flashcards.title')} onClose={onClose}>
      <p className="flashcard-instructions">{t('flashcards.instructions')}</p>

      <button
        type="button"
        className={`flashcard-card ${revealed ? 'is-revealed' : ''}`}
        aria-pressed={revealed}
        aria-label={revealed ? answer : t('flashcards.tapToReveal')}
        onClick={() => setRevealed((current) => !current)}
      >
        <span className="flashcard-staff">
          <Staff
            clef={question.clef}
            note={question.note}
            theme={theme}
            keySignature={config.keySignature}
          />
        </span>
        <span className="flashcard-face">
          {revealed ? (
            <strong className="flashcard-answer">{answer}</strong>
          ) : (
            <span className="flashcard-prompt">{t('flashcards.tapToReveal')}</span>
          )}
        </span>
      </button>

      <div className="flashcard-meta">
        <span>{clef}</span>
        <span>{t('flashcards.cardCount', { count: index + 1 })}</span>
      </div>

      <div className="flashcard-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setRevealed((current) => !current)}
        >
          {revealed ? t('flashcards.hide') : t('flashcards.reveal')}
        </button>
        {soundEnabled && (
          <button type="button" className="btn btn-ghost" onClick={handlePlay}>
            {t('flashcards.play')}
          </button>
        )}
        <button type="button" className="btn btn-primary" onClick={handleNext}>
          {t('flashcards.next')}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {t('flashcards.close')}
        </button>
      </div>
    </Dialog>
  );
}
