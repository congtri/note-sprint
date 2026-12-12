import { useEffect, useMemo } from 'react';
import {
  createWorksheetQuestions,
  type ExerciseConfig,
} from '../../domain/exercise';
import { useI18n } from '../../i18n/I18nContext';
import { noteLabel } from '../noteLabels';
import { Staff } from './Staff';

interface WorksheetProps {
  open: boolean;
  config: ExerciseConfig;
  onClose: () => void;
}

const WORKSHEET_QUESTIONS = 20;

/**
 * Printable worksheet generated from the current practice setup. Renders
 * VexFlow staves in an overlay and uses the browser print dialog, so it stays
 * offline and needs no PDF library.
 */
export function Worksheet({ open, config, onClose }: WorksheetProps) {
  const { t, language } = useI18n();
  const questions = useMemo(
    () =>
      open
        ? createWorksheetQuestions(
            { ...config, sessionMode: 'questions', targets: undefined },
            WORKSHEET_QUESTIONS,
          )
        : [],
    [open, config],
  );

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="worksheet-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t('worksheet.title')}
    >
      <div className="worksheet-panel">
        <div className="worksheet-toolbar">
          <div>
            <h2>{t('worksheet.title')}</h2>
            <p>{t('worksheet.subtitle', { count: questions.length })}</p>
          </div>
          <div className="worksheet-actions">
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              {t('worksheet.print')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('worksheet.close')}
            </button>
          </div>
        </div>

        <div className="worksheet" id="worksheet-print">
          <header className="worksheet-header">
            <div>
              <h1>{t('worksheet.docTitle')}</h1>
              <p>{t('worksheet.instructions')}</p>
            </div>
            <span className="worksheet-meta">
              {language === 'vi' ? 'Tên: ____________________' : 'Name: ____________________'}
            </span>
          </header>

          <div className="worksheet-grid">
            {questions.map((question, index) => (
              <div className="worksheet-item" key={question.id}>
                <span className="worksheet-number">{index + 1}</span>
                <Staff
                  clef={question.clef}
                  note={question.note}
                  theme="light"
                  keySignature={config.keySignature}
                />
              </div>
            ))}
          </div>

          <section className="worksheet-answer-key">
            <h2>{t('worksheet.answerKey')}</h2>
            <ol className="worksheet-answers">
              {questions.map((question) => (
                <li key={question.id}>
                  {noteLabel(question.note, 'letter')}
                  <span>
                    {question.clef === 'treble'
                      ? t('clef.label.treble')
                      : t('clef.label.bass')}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
