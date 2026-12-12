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

export const NOTE_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type NoteLetter = (typeof NOTE_LETTERS)[number];

export interface Note {
  letter: NoteLetter;
  octave: number;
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
  return `${note.letter}${note.octave}`;
}

export function notesEqual(a: Note, b: Note): boolean {
  return a.letter === b.letter && a.octave === b.octave;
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
  return (note.octave + 1) * 12 + SEMITONES_FROM_C[note.letter];
}

/** Equal-temperament frequency in Hz (A4 = 440 Hz). */
export function noteFrequency(note: Note): number {
  return 440 * 2 ** ((noteToMidi(note) - 69) / 12);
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

export function rangePresetId(range: NoteRange): RangePresetId | null {
  const match = RANGE_PRESETS.find(
    (preset) => preset.range.min === range.min && preset.range.max === range.max,
  );
  return match ? match.id : null;
}

export function clefsForMode(mode: ClefMode): Clef[] {
  return mode === 'both' ? ['treble', 'bass'] : [mode];
}
