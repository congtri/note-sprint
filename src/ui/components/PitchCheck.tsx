import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createQuestionGenerator,
  type ExerciseConfig,
  type Question,
} from '../../domain/exercise';
import { noteToMidi, transposeNote } from '../../domain/notes';
import { useI18n } from '../../i18n/I18nContext';
import type { NoteNaming, NoteSound } from '../../storage/types';
import { usePitchDetection } from '../hooks/usePitchDetection';
import { noteLabel } from '../noteLabels';
import { playFeedbackSound, playPianoNote } from '../sound';
import { Staff } from './Staff';

interface PitchCheckProps {
  open: boolean;
  config: ExerciseConfig;
  noteNaming: NoteNaming;
  noteSound: NoteSound;
  soundEnabled: boolean;
  theme: 'light' | 'dark';
  onClose: () => void;
}

const MATCH_CENTS = 35;
const HOLD_MS = 400;

/**
 * Microphone-based pitch check: shows a note and verifies that the learner
 * plays or sings it in tune. It is a practice tool, not a scored session.
 */
export function PitchCheck({
  open,
  config,
  noteNaming,
  noteSound,
  soundEnabled,
  theme,
  onClose,
}: PitchCheckProps) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [question, setQuestion] = useState<Question | null>(null);
  const [matched, setMatched] = useState(false);
  const holdStartRef = useRef<number | null>(null);
  const referenceUntilRef = useRef(0);
  const { status, reading, start, stop } = usePitchDetection();

  useEffect(() => {
    if (!open) return;
    const generator = createQuestionGenerator(
      { ...config, sessionMode: 'questions', targets: undefined },
      Math.random,
    );
    setQuestion(generator.next());
    setMatched(false);
    holdStartRef.current = null;
  }, [open, index, config]);

  useEffect(() => {
    if (!open) {
      stop();
      setMatched(false);
      holdStartRef.current = null;
    }
  }, [open, stop]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        stop();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, stop]);

  const targetMidi = question
    ? noteToMidi(question.note) + config.transposition
    : null;
  const inTune =
    reading !== null &&
    targetMidi !== null &&
    reading.midi === targetMidi &&
    Math.abs(reading.cents) <= MATCH_CENTS;

  useEffect(() => {
    if (
      !open ||
      !question ||
      matched ||
      status !== 'listening' ||
      !inTune ||
      performance.now() < referenceUntilRef.current
    ) {
      holdStartRef.current = null;
      return;
    }
    const now = performance.now();
    if (holdStartRef.current === null) {
      holdStartRef.current = now;
      return;
    }
    if (now - holdStartRef.current >= HOLD_MS) {
      setMatched(true);
      if (soundEnabled) playFeedbackSound(true, true);
    }
  }, [open, question, matched, status, inTune, soundEnabled]);

  const statusText = useMemo(() => {
    if (matched) return t('pitch.matched');
    if (status === 'requesting') return t('pitch.requesting');
    if (status === 'denied') return t('pitch.denied');
    if (status === 'unsupported') return t('pitch.unsupported');
    if (status === 'error') return t('pitch.error');
    if (status === 'listening') {
      return reading ? t('pitch.listening') : t('pitch.noSignal');
    }
    return t('pitch.idle');
  }, [matched, status, reading, t]);

  if (!open) return null;

  const detected = matched && question
    ? noteLabel(question.note, noteNaming)
    : reading
      ? noteLabel(
          transposeNote(reading.note, -config.transposition),
          noteNaming,
        )
      : '—';

  const handleClose = () => {
    stop();
    onClose();
  };

  const handleNext = () => {
    setMatched(false);
    holdStartRef.current = null;
    setIndex((current) => current + 1);
  };

  return (
    <div
      className="pitch-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t('pitch.title')}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div className="pitch-panel">
        <div className="pitch-header">
          <div>
            <h2>{t('pitch.title')}</h2>
            <p>{t('pitch.instructions')}</p>
          </div>
          <button type="button" className="btn btn-ghost btn-small" onClick={handleClose}>
            {t('pitch.close')}
          </button>
        </div>

        {question && (
          <>
            <div className="pitch-staff">
              <Staff
                clef={question.clef}
                note={question.note}
                theme={theme}
                keySignature={config.keySignature}
              />
            </div>

            <div className={`pitch-detected ${inTune || matched ? 'is-correct' : ''}`}>
              <span className="pitch-detected-label">{t('pitch.detected')}</span>
              <span className="pitch-detected-note">{detected}</span>
              {reading && !matched && (
                <span className="pitch-cents">
                  {reading.cents >= 0 ? '+' : ''}
                  {Math.round(reading.cents)}¢
                </span>
              )}
            </div>

            {config.transposition !== 0 && (
              <p className="pitch-hint">{t('pitch.transposedHint')}</p>
            )}

            {status === 'listening' && reading && (
              <div
                className={`pitch-meter ${inTune ? 'is-in-tune' : ''}`}
                aria-hidden="true"
              >
                <div className="pitch-meter-track">
                  <span className="pitch-meter-center" />
                  <span
                    className="pitch-meter-needle"
                    style={{
                      left: `${50 + Math.max(-50, Math.min(50, reading.cents))}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <p className="pitch-status" role="status" aria-live="polite">
              {statusText}
            </p>
            {status === 'denied' && (
              <p className="pitch-hint">{t('pitch.deniedHint')}</p>
            )}

            <div className="pitch-actions">
              {status === 'listening' ? (
                <button type="button" className="btn btn-ghost" onClick={stop}>
                  {t('pitch.stop')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void start()}
                  disabled={status === 'requesting'}
                >
                  {status === 'requesting' ? t('pitch.requesting') : t('pitch.start')}
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  playPianoNote(
                    transposeNote(question.note, config.transposition),
                    noteSound,
                  );
                  // Ignore the reference tone picked up by the microphone.
                  referenceUntilRef.current = performance.now() + 1600;
                  holdStartRef.current = null;
                }}
              >
                {t('pitch.playReference')}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleNext}
                disabled={!matched}
              >
                {t('pitch.next')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
