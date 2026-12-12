import {
  TRANSPOSITION_OPTIONS,
  type KeySignatureName,
  type Note,
  type NoteLetter,
  type TranspositionId,
} from '../domain/notes';
import type { Translate } from '../i18n/I18nContext';
import type { MessageKey } from '../i18n/messages';
import type { NoteNaming } from '../storage/types';

/** Vietnamese solfège syllables, used only for display. */
const SOLFEGE: Record<NoteLetter, string> = {
  C: 'Đô',
  D: 'Rê',
  E: 'Mi',
  F: 'Fa',
  G: 'Sol',
  A: 'La',
  B: 'Si',
};

const ACCIDENTAL_SYMBOLS = { '#': '♯', b: '♭' } as const;

/**
 * Display name for a note. Answers and storage always use letter + octave;
 * this only changes what the interface shows.
 */
export function noteLabel(
  note: Pick<Note, 'letter' | 'octave' | 'accidental'>,
  naming: NoteNaming,
): string {
  const name = naming === 'solfege' ? SOLFEGE[note.letter] : note.letter;
  const accidental = note.accidental ? ACCIDENTAL_SYMBOLS[note.accidental] : '';
  return `${name}${accidental}${note.octave}`;
}

/** Localised "G major" / "A minor" label for a key signature. */
export function keySignatureLabel(
  key: KeySignatureName,
  t: Translate,
): string {
  const minor = key.endsWith('m');
  const name = minor ? key.slice(0, -1) : key;
  return t(minor ? 'keySignature.minor' : 'keySignature.major', { key: name });
}

const TRANSPOSITION_KEYS: Record<TranspositionId, MessageKey> = {
  concert: 'transposition.concert',
  bb: 'transposition.bb',
  eb: 'transposition.eb',
  f: 'transposition.f',
  a: 'transposition.a',
  tenorSax: 'transposition.tenorSax',
};

/** Label for a non-concert transposition, or null for concert pitch. */
export function transpositionLabel(
  semitones: number,
  t: Translate,
): string | null {
  const option = TRANSPOSITION_OPTIONS.find(
    (item) => item.semitones === semitones,
  );
  return option && option.semitones !== 0
    ? t(TRANSPOSITION_KEYS[option.id])
    : null;
}
