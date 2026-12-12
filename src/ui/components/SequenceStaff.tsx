import { useEffect, useRef } from 'react';
import {
  keySignatureAccidental,
  keySignatureVexflowSpec,
  type Clef,
  type KeySignatureName,
  type Note,
} from '../../domain/notes';
import { useI18n } from '../../i18n/I18nContext';

interface SequenceStaffProps {
  clef: Clef;
  notes: readonly Note[];
  theme: 'light' | 'dark';
  keySignature?: KeySignatureName;
}

const WIDTH = 760;
const HEIGHT = 220;
const SCALE = 1.6;
const STAVE_X = 12;
const STAVE_Y = 2;
const STAVE_WIDTH = WIDTH / SCALE - STAVE_X * 2;

/** Renders a short sequence of quarter notes on one staff. */
export function SequenceStaff({
  clef,
  notes,
  theme,
  keySignature = 'C',
}: SequenceStaffProps) {
  const { t } = useI18n();
  const hostRef = useRef<HTMLDivElement>(null);
  const signature = notes
    .map((note) => `${note.letter}${note.accidental ?? ''}${note.octave}`)
    .join(',');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    host.replaceChildren();

    void (async () => {
      try {
        const { Accidental, Formatter, Renderer, Stave, StaveNote, Voice } =
          await import('vexflow/bravura');
        if (cancelled || !hostRef.current) return;

        if (typeof document !== 'undefined' && document.fonts) {
          try {
            await Promise.all([
              document.fonts.load('30pt Bravura'),
              document.fonts.load('10pt Bravura'),
              document.fonts.load('10pt Academico'),
            ]);
            await document.fonts.ready;
          } catch {
            // Rendering still works with fallback metrics.
          }
        }
        if (cancelled || !hostRef.current) return;

        host.replaceChildren();
        const renderer = new Renderer(host, Renderer.Backends.SVG);
        renderer.resize(WIDTH, HEIGHT);
        host.style.width = '';
        const context = renderer.getContext();
        const svgElement = host.querySelector('svg');
        if (svgElement) {
          svgElement.removeAttribute('width');
          svgElement.removeAttribute('height');
          svgElement.style.width = '100%';
          svgElement.style.height = 'auto';
        }
        context.scale(SCALE, SCALE);

        const ink = theme === 'dark' ? '#f8fafc' : '#172033';
        context.setFillStyle(ink);
        context.setStrokeStyle(ink);

        const stave = new Stave(STAVE_X, STAVE_Y, STAVE_WIDTH);
        stave.addClef(clef);
        if (keySignature !== 'C') {
          stave.addKeySignature(keySignatureVexflowSpec(keySignature));
        }
        stave.setContext(context).draw();

        const staveNotes = notes.map((note) => {
          const implied = keySignatureAccidental(keySignature, note.letter);
          const displayed = note.accidental;
          const keyAccidental = displayed === implied ? '' : (displayed ?? '');
          const staveNote = new StaveNote({
            keys: [`${note.letter.toLowerCase()}${keyAccidental}/${note.octave}`],
            duration: 'q',
            clef,
          });
          if (displayed !== implied) {
            staveNote.addModifier(new Accidental(displayed ?? 'n'), 0);
          }
          staveNote.setStyle({ fillStyle: ink, strokeStyle: ink });
          return staveNote;
        });

        const voice = new Voice({
          numBeats: Math.max(1, notes.length),
          beatValue: 4,
        });
        voice.addTickables(staveNotes);
        new Formatter()
          .joinVoices([voice])
          .format([voice], STAVE_WIDTH - 40);
        voice.draw(context, stave);
      } catch (error) {
        console.error('Could not render melody notation', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clef, keySignature, signature, theme]);

  return (
    <div
      className="sequence-staff"
      ref={hostRef}
      role="img"
      aria-label={t('melody.staffLabel', {
        count: notes.length,
        clef: clef === 'treble' ? t('clef.label.treble') : t('clef.label.bass'),
      })}
    />
  );
}
