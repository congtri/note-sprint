import { useEffect, useRef } from 'react';
import {
  keySignatureAccidental,
  keySignatureVexflowSpec,
  type Clef,
  type KeySignatureName,
  type Note,
} from '../../domain/notes';
import { useI18n } from '../../i18n/I18nContext';

interface StaffProps {
  clef: Clef;
  note: Note;
  theme: 'light' | 'dark';
  /** Major key signature; defaults to C (no key accidentals). */
  keySignature?: KeySignatureName;
}

const WIDTH = 520;
const HEIGHT = 210;
/** VexFlow zoom: a larger view scale makes staff, clef and noteheads legible. */
const SCALE = 1.6;
const STAVE_X = 12;
const STAVE_Y = 2;
const STAVE_WIDTH = WIDTH / SCALE - STAVE_X * 2;
const CENTER_X = STAVE_X + STAVE_WIDTH / 2;

/**
 * Renders a single note on a five-line staff with VexFlow (SVG).
 * Note position comes from the note letter + octave; the clef-aware domain
 * mapping is verified against VexFlow's table in the unit tests.
 *
 * VexFlow is loaded on demand so the initial app shell stays small; the chunk
 * is still precached by the service worker for offline use.
 */
export function Staff({ clef, note, theme, keySignature = 'C' }: StaffProps) {
  const { t } = useI18n();
  const hostRef = useRef<HTMLDivElement>(null);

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

        // VexFlow measures glyph widths with a canvas. The Bravura font is
        // embedded and loads asynchronously, so wait for it before drawing;
        // otherwise stems and ledger lines are spaced with fallback metrics.
        if (typeof document !== 'undefined' && document.fonts) {
          try {
            await Promise.all([
              document.fonts.load('30pt Bravura'),
              document.fonts.load('10pt Bravura'),
              document.fonts.load('10pt Academico'),
            ]);
            await document.fonts.ready;
          } catch {
            // Fall through: rendering still works with fallback metrics.
          }
        }
        if (cancelled || !hostRef.current) return;

        host.replaceChildren();

        const renderer = new Renderer(host, Renderer.Backends.SVG);
        renderer.resize(WIDTH, HEIGHT);
        // VexFlow writes an inline pixel width on the container, which would
        // defeat the responsive 100% width. Keep the SVG sizing within CSS.
        host.style.width = '';
        const context = renderer.getContext();
        const svgElement = host.querySelector('svg');
        if (svgElement) {
          // VexFlow sets an inline pixel width; let the container scale it.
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

        const implied = keySignatureAccidental(keySignature, note.letter);
        const displayed = note.accidental;
        // The accidental is only drawn when it differs from the key signature.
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
        // VexFlow left-aligns a single note after the clef; centre it instead.
        const voice = new Voice({ numBeats: 1, beatValue: 4 });
        voice.addTickables([staveNote]);
        new Formatter().joinVoices([voice]).format([voice], 180);
        voice.draw(context, stave);

        const noteGroup = host.querySelector<SVGGElement>('.vf-stavenote');
        const noteHead = noteGroup?.querySelector<SVGGElement>('.vf-notehead');
        if (noteGroup && noteHead) {
          const bounds = noteHead.getBBox();
          const dx = CENTER_X - (bounds.x + bounds.width / 2);
          noteGroup.setAttribute('transform', `translate(${dx} 0)`);
        }
      } catch (error) {
        console.error('Could not render notation', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clef, note.letter, note.accidental, note.octave, keySignature, theme]);

  return (
    <div
      className="staff"
      ref={hostRef}
      role="img"
      aria-label={t('staff.label', {
        clef: clef === 'treble' ? t('clef.label.treble') : t('clef.label.bass'),
      })}
    />
  );
}
