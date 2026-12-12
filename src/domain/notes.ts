/**
 * Music domain: note identity and staff-position mapping.
 *
 * A single mapping is used everywhere: `staffPosition` is the number of
 * diatonic steps above the bottom line of the five-line staff.
 *   0  = bottom line (E4 in treble, G2 in bass)
 *   1  = first space
 *   2  = second line
 *   -1 = space directly below the staff
 *   -2 = first ledger line below the staff
 * This keeps all music-theory maths in one tested place.
 */

export type Clef = 'treble' | 'bass';
export type ClefMode = Clef | 'both';

export type Accidental = '#' | 'b';

export const NOTE_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type NoteLetter = (typeof NOTE_LETTERS)[number];

export type KeySignatureName =
  | 'C'
  | 'G'
  | 'D'
  | 'A'
  | 'E'
  | 'B'
  | 'F#'
  | 'C#'
  | 'F'
  | 'Bb'
  | 'Eb'
  | 'Ab'
  | 'Db'
  | 'Gb'
  | 'Cb'
  | 'Am'
  | 'Em'
  | 'Bm'
  | 'F#m'
  | 'C#m'
  | 'G#m'
  | 'D#m'
  | 'A#m'
  | 'Dm'
  | 'Gm'
  | 'Cm'
  | 'Fm'
  | 'Bbm'
  | 'Ebm'
  | 'Abm';

export type KeySignatureMode = 'major' | 'minor';

export interface KeySignatureDefinition {
  name: KeySignatureName;
  mode: KeySignatureMode;
  /** Relative major key spec used for drawing the same accidentals. */
  vexflowSpec: KeySignatureName;
  accidentalByLetter: Partial<Record<NoteLetter, Accidental>>;
}

const SHARP_ORDER: readonly NoteLetter[] = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER: readonly NoteLetter[] = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

function makeKeySignature(
  name: KeySignatureName,
  mode: KeySignatureMode,
  sharps: number,
  flats: number,
  vexflowSpec: KeySignatureName = name,
): KeySignatureDefinition {
  const accidentalByLetter: Partial<Record<NoteLetter, Accidental>> = {};
  for (let index = 0; index < sharps; index += 1) {
    accidentalByLetter[SHARP_ORDER[index] as NoteLetter] = '#';
  }
  for (let index = 0; index < flats; index += 1) {
    accidentalByLetter[FLAT_ORDER[index] as NoteLetter] = 'b';
  }
  return { name, mode, vexflowSpec, accidentalByLetter };
}

/** Major and relative-minor key signatures through seven sharps/flats. */
export const KEY_SIGNATURES: readonly KeySignatureDefinition[] = [
  makeKeySignature('C', 'major', 0, 0),
  makeKeySignature('G', 'major', 1, 0),
  makeKeySignature('D', 'major', 2, 0),
  makeKeySignature('A', 'major', 3, 0),
  makeKeySignature('E', 'major', 4, 0),
  makeKeySignature('B', 'major', 5, 0),
  makeKeySignature('F#', 'major', 6, 0),
  makeKeySignature('C#', 'major', 7, 0),
  makeKeySignature('F', 'major', 0, 1),
  makeKeySignature('Bb', 'major', 0, 2),
  makeKeySignature('Eb', 'major', 0, 3),
  makeKeySignature('Ab', 'major', 0, 4),
  makeKeySignature('Db', 'major', 0, 5),
  makeKeySignature('Gb', 'major', 0, 6),
  makeKeySignature('Cb', 'major', 0, 7),
  makeKeySignature('Am', 'minor', 0, 0, 'C'),
  makeKeySignature('Em', 'minor', 1, 0, 'G'),
  makeKeySignature('Bm', 'minor', 2, 0, 'D'),
  makeKeySignature('F#m', 'minor', 3, 0, 'A'),
  makeKeySignature('C#m', 'minor', 4, 0, 'E'),
  makeKeySignature('G#m', 'minor', 5, 0, 'B'),
  makeKeySignature('D#m', 'minor', 6, 0, 'F#'),
  makeKeySignature('A#m', 'minor', 7, 0, 'C#'),
  makeKeySignature('Dm', 'minor', 0, 1, 'F'),
  makeKeySignature('Gm', 'minor', 0, 2, 'Bb'),
  makeKeySignature('Cm', 'minor', 0, 3, 'Eb'),
  makeKeySignature('Fm', 'minor', 0, 4, 'Ab'),
  makeKeySignature('Bbm', 'minor', 0, 5, 'Db'),
  makeKeySignature('Ebm', 'minor', 0, 6, 'Gb'),
  makeKeySignature('Abm', 'minor', 0, 7, 'Cb'),
];

export function keySignatureDefinition(
  key: KeySignatureName,
): KeySignatureDefinition | undefined {
  return KEY_SIGNATURES.find((item) => item.name === key);
}

export function keySignatureVexflowSpec(key: KeySignatureName): KeySignatureName {
  return keySignatureDefinition(key)?.vexflowSpec ?? 'C';
}

export function isKeySignatureName(value: unknown): value is KeySignatureName {
  return KEY_SIGNATURES.some((key) => key.name === value);
}

/** Accidental implied by the key signature for a letter, if any. */
export function keySignatureAccidental(
  key: KeySignatureName,
  letter: NoteLetter,
): Accidental | undefined {
  return keySignatureDefinition(key)?.accidentalByLetter[letter];
}

export interface Note {
  letter: NoteLetter;
  octave: number;
  /** Sharp or flat; omitted means natural. */
  accidental?: Accidental;
}

const PITCH_CLASSES: ReadonlyArray<{
  letter: NoteLetter;
  accidental?: Accidental;
}> = [
  { letter: 'C' },
  { letter: 'C', accidental: '#' },
  { letter: 'D' },
  { letter: 'D', accidental: '#' },
  { letter: 'E' },
  { letter: 'F' },
  { letter: 'F', accidental: '#' },
  { letter: 'G' },
  { letter: 'G', accidental: '#' },
  { letter: 'A' },
  { letter: 'A', accidental: '#' },
  { letter: 'B' },
];

/** Nearest written note for a MIDI number (sharps are preferred for display). */
export function noteFromMidi(midi: number): Note {
  const rounded = Math.round(midi);
  const pitchClass = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  const { letter, accidental } = PITCH_CLASSES[pitchClass] as (typeof PITCH_CLASSES)[number];
  return {
    letter,
    octave,
    ...(accidental ? { accidental } : {}),
  };
}

export interface NoteRange {
  /** Lowest staff position (inclusive), relative to the bottom staff line. */
  min: number;
  /** Highest staff position (inclusive), relative to the bottom staff line. */
  max: number;
}

/** Supported staff positions: staff plus up to two ledger lines on either side. */
export const MIN_STAFF_POSITION = -4;
export const MAX_STAFF_POSITION = 12;

/**
 * Bottom line of the staff for each clef:
 * treble = E4, bass = G2.
 */
const CLEF_BOTTOM_LINE: Record<Clef, Note> = {
  treble: { letter: 'E', octave: 4 },
  bass: { letter: 'G', octave: 2 },
};

/** Diatonic pitch number: each octave contains 7 letters (C=0 ... B=6). */
export function toDiatonicPitch(note: Note): number {
  return note.octave * 7 + NOTE_LETTERS.indexOf(note.letter);
}

export function fromDiatonicPitch(pitch: number): Note {
  const letterIndex = ((pitch % 7) + 7) % 7;
  const octave = Math.floor(pitch / 7);
  return { letter: NOTE_LETTERS[letterIndex] as NoteLetter, octave };
}

export function isNoteLetter(value: unknown): value is NoteLetter {
  return typeof value === 'string' && (NOTE_LETTERS as readonly string[]).includes(value);
}

export function isAccidental(value: unknown): value is Accidental {
  return value === '#' || value === 'b';
}

export function applyAccidental(note: Note, accidental?: Accidental): Note {
  return accidental ? { ...note, accidental } : { letter: note.letter, octave: note.octave };
}

export function bottomLineNote(clef: Clef): Note {
  return CLEF_BOTTOM_LINE[clef];
}

/** Musical note -> diatonic staff position for a clef. */
export function staffPositionOf(note: Note, clef: Clef): number {
  return toDiatonicPitch(note) - toDiatonicPitch(CLEF_BOTTOM_LINE[clef]);
}

/** Diatonic staff position -> musical note for a clef. */
export function noteAtStaffPosition(position: number, clef: Clef): Note {
  return fromDiatonicPitch(toDiatonicPitch(CLEF_BOTTOM_LINE[clef]) + position);
}

export function formatNote(note: Note): string {
  return `${note.letter}${note.accidental ?? ''}${note.octave}`;
}

export function notesEqual(a: Note, b: Note): boolean {
  return (
    a.letter === b.letter &&
    a.octave === b.octave &&
    (a.accidental ?? undefined) === (b.accidental ?? undefined)
  );
}

export function formatStaffPosition(position: number, clef: Clef): string {
  return formatNote(noteAtStaffPosition(position, clef));
}

const SEMITONES_FROM_C: Record<NoteLetter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** MIDI note number (C4 = 60, A4 = 69). */
export function noteToMidi(note: Note): number {
  const accidentalOffset = note.accidental === '#' ? 1 : note.accidental === 'b' ? -1 : 0;
  return (note.octave + 1) * 12 + SEMITONES_FROM_C[note.letter] + accidentalOffset;
}

/** Equal-temperament frequency in Hz (A4 = 440 Hz). */
export function noteFrequency(note: Note): number {
  return 440 * 2 ** ((noteToMidi(note) - 69) / 12);
}

export type TranspositionId =
  | 'concert'
  | 'bb'
  | 'eb'
  | 'f'
  | 'a'
  | 'tenorSax';

export interface TranspositionOption {
  id: TranspositionId;
  semitones: number;
}

/** Written pitch -> concert pitch offsets for common transposing instruments. */
export const TRANSPOSITION_OPTIONS: readonly TranspositionOption[] = [
  { id: 'concert', semitones: 0 },
  { id: 'bb', semitones: -2 },
  { id: 'eb', semitones: -9 },
  { id: 'f', semitones: -7 },
  { id: 'a', semitones: -3 },
  { id: 'tenorSax', semitones: -14 },
];

export function isTranspositionSemitones(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    TRANSPOSITION_OPTIONS.some((option) => option.semitones === value)
  );
}

/** Transposes a written note by a concert-pitch offset. */
export function transposeNote(note: Note, semitones: number): Note {
  return noteFromMidi(noteToMidi(note) + semitones);
}

export function isSupportedStaffPosition(position: number): boolean {
  return (
    Number.isInteger(position) &&
    position >= MIN_STAFF_POSITION &&
    position <= MAX_STAFF_POSITION
  );
}

export function isValidRange(range: NoteRange): boolean {
  return (
    Number.isInteger(range.min) &&
    Number.isInteger(range.max) &&
    isSupportedStaffPosition(range.min) &&
    isSupportedStaffPosition(range.max) &&
    range.min <= range.max
  );
}

export function positionsInRange(range: NoteRange): number[] {
  if (!isValidRange(range)) return [];
  const positions: number[] = [];
  for (let position = range.min; position <= range.max; position += 1) {
    positions.push(position);
  }
  return positions;
}

export function clampStaffPosition(position: number): number {
  return Math.min(MAX_STAFF_POSITION, Math.max(MIN_STAFF_POSITION, position));
}

export function clampRange(range: NoteRange): NoteRange {
  const min = clampStaffPosition(Math.round(range.min));
  const max = clampStaffPosition(Math.round(range.max));
  return min <= max ? { min, max } : { min: max, max: min };
}

export type RangePresetId = 'staff' | 'one-ledger' | 'two-ledger';

export const RANGE_PRESETS: ReadonlyArray<{
  id: RangePresetId;
  range: NoteRange;
}> = [
  { id: 'staff', range: { min: 0, max: 8 } },
  { id: 'one-ledger', range: { min: -2, max: 10 } },
  { id: 'two-ledger', range: { min: -4, max: 12 } },
];

export const DEFAULT_NOTE_RANGE: NoteRange = { min: 0, max: 8 };

export type InstrumentProfileId =
  | 'piano'
  | 'violin'
  | 'cello'
  | 'flute'
  | 'guitar'
  | 'voice';

export interface InstrumentProfile {
  id: InstrumentProfileId;
  clefMode: ClefMode;
  range: NoteRange;
}

/**
 * Approximate written ranges for common instruments, limited to the staff
 * positions the app supports. Transposing instruments are intentionally not
 * included because concert vs written pitch is a separate feature.
 */
export const INSTRUMENT_PROFILES: readonly InstrumentProfile[] = [
  { id: 'piano', clefMode: 'both', range: { min: -4, max: 12 } },
  { id: 'violin', clefMode: 'treble', range: { min: -2, max: 12 } },
  { id: 'cello', clefMode: 'bass', range: { min: -4, max: 10 } },
  { id: 'flute', clefMode: 'treble', range: { min: 0, max: 12 } },
  { id: 'guitar', clefMode: 'treble', range: { min: -4, max: 10 } },
  { id: 'voice', clefMode: 'treble', range: { min: -3, max: 8 } },
];

export function instrumentProfileId(
  clefMode: ClefMode,
  range: NoteRange,
): InstrumentProfileId | null {
  const match = INSTRUMENT_PROFILES.find(
    (profile) =>
      profile.clefMode === clefMode &&
      profile.range.min === range.min &&
      profile.range.max === range.max,
  );
  return match ? match.id : null;
}

export function rangePresetId(range: NoteRange): RangePresetId | null {
  const match = RANGE_PRESETS.find(
    (preset) => preset.range.min === range.min && preset.range.max === range.max,
  );
  return match ? match.id : null;
}

export function clefsForMode(mode: ClefMode): Clef[] {
  return mode === 'both' ? ['treble', 'bass'] : [mode];
}
