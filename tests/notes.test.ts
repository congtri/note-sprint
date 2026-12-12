import { describe, expect, it } from 'vitest';
import { Accidental, Stave, StaveNote } from 'vexflow/bravura';
import {
  INSTRUMENT_PROFILES,
  KEY_SIGNATURES,
  MAX_STAFF_POSITION,
  MIN_STAFF_POSITION,
  TRANSPOSITION_OPTIONS,
  clefsForMode,
  formatNote,
  formatStaffPosition,
  instrumentProfileId,
  isKeySignatureName,
  isTranspositionSemitones,
  isValidRange,
  keySignatureAccidental,
  keySignatureVexflowSpec,
  noteAtStaffPosition,
  noteFrequency,
  noteToMidi,
  notesEqual,
  staffPositionOf,
  transposeNote,
  type Clef,
} from '../src/domain/notes';

describe('clef reference notes', () => {
  it('places E4 on the treble bottom line', () => {
    expect(staffPositionOf({ letter: 'E', octave: 4 }, 'treble')).toBe(0);
    expect(formatStaffPosition(0, 'treble')).toBe('E4');
  });

  it('places F4 in the treble bottom space', () => {
    expect(staffPositionOf({ letter: 'F', octave: 4 }, 'treble')).toBe(1);
    expect(formatStaffPosition(1, 'treble')).toBe('F4');
  });

  it('places G4 on the treble second line', () => {
    expect(staffPositionOf({ letter: 'G', octave: 4 }, 'treble')).toBe(2);
    expect(formatStaffPosition(2, 'treble')).toBe('G4');
  });

  it('places F5 on the treble top line', () => {
    expect(staffPositionOf({ letter: 'F', octave: 5 }, 'treble')).toBe(8);
  });

  it('places G2 on the bass bottom line', () => {
    expect(staffPositionOf({ letter: 'G', octave: 2 }, 'bass')).toBe(0);
    expect(formatStaffPosition(0, 'bass')).toBe('G2');
  });

  it('places A2 in the bass bottom space', () => {
    expect(staffPositionOf({ letter: 'A', octave: 2 }, 'bass')).toBe(1);
    expect(formatStaffPosition(1, 'bass')).toBe('A2');
  });

  it('places B2 on the bass second line', () => {
    expect(staffPositionOf({ letter: 'B', octave: 2 }, 'bass')).toBe(2);
    expect(formatStaffPosition(2, 'bass')).toBe('B2');
  });

  it('places A3 on the bass top line', () => {
    expect(staffPositionOf({ letter: 'A', octave: 3 }, 'bass')).toBe(8);
  });
});

describe('staff position mapping', () => {
  it('handles notes above and below the staff', () => {
    expect(formatStaffPosition(-2, 'treble')).toBe('C4');
    expect(formatStaffPosition(10, 'treble')).toBe('A5');
    expect(formatStaffPosition(-2, 'bass')).toBe('E2');
    expect(formatStaffPosition(10, 'bass')).toBe('C4');
  });

  it('round-trips note -> position -> note for every supported position', () => {
    for (const clef of clefsForMode('both')) {
      for (let position = MIN_STAFF_POSITION; position <= MAX_STAFF_POSITION; position += 1) {
        const note = noteAtStaffPosition(position, clef);
        expect(staffPositionOf(note, clef)).toBe(position);
      }
    }
  });

  it('moves one diatonic step per staff step', () => {
    for (const clef of clefsForMode('both')) {
      for (let position = MIN_STAFF_POSITION; position < MAX_STAFF_POSITION; position += 1) {
        const lower = noteAtStaffPosition(position, clef);
        const upper = noteAtStaffPosition(position + 1, clef);
        const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
        const lowerIndex = letters.indexOf(lower.letter);
        const upperIndex = letters.indexOf(upper.letter);
        expect((lowerIndex + 1) % 7).toBe(upperIndex);
      }
    }
  });
});

describe('pitch and playback frequency', () => {
  it('converts notes to MIDI note numbers', () => {
    expect(noteToMidi({ letter: 'C', octave: 4 })).toBe(60);
    expect(noteToMidi({ letter: 'E', octave: 4 })).toBe(64);
    expect(noteToMidi({ letter: 'A', octave: 4 })).toBe(69);
    expect(noteToMidi({ letter: 'G', octave: 2 })).toBe(43);
    expect(noteToMidi({ letter: 'C', octave: 5 })).toBe(72);
  });

  it('converts notes to equal-temperament frequencies', () => {
    expect(noteFrequency({ letter: 'A', octave: 4 })).toBeCloseTo(440, 5);
    expect(noteFrequency({ letter: 'C', octave: 4 })).toBeCloseTo(261.626, 2);
    expect(noteFrequency({ letter: 'E', octave: 4 })).toBeCloseTo(329.628, 2);
    expect(noteFrequency({ letter: 'C', octave: 5 })).toBeCloseTo(523.251, 2);
  });
});

describe('accidentals', () => {
  it('formats and compares notes with sharps and flats', () => {
    expect(formatNote({ letter: 'C', octave: 4, accidental: '#' })).toBe('C#4');
    expect(formatNote({ letter: 'D', octave: 4, accidental: 'b' })).toBe('Db4');
    expect(notesEqual({ letter: 'C', octave: 4 }, { letter: 'C', octave: 4 })).toBe(true);
    expect(
      notesEqual({ letter: 'C', octave: 4, accidental: '#' }, { letter: 'C', octave: 4 }),
    ).toBe(false);
    expect(
      notesEqual(
        { letter: 'D', octave: 4, accidental: 'b' },
        { letter: 'D', octave: 4, accidental: 'b' },
      ),
    ).toBe(true);
  });

  it('applies accidentals to pitch and frequency', () => {
    expect(noteToMidi({ letter: 'C', octave: 4, accidental: '#' })).toBe(61);
    expect(noteToMidi({ letter: 'D', octave: 4, accidental: 'b' })).toBe(61);
    expect(noteFrequency({ letter: 'A', octave: 4, accidental: '#' })).toBeCloseTo(466.164, 2);
  });
});

describe('key signatures', () => {
  it('knows all major and minor keys and their implied accidentals', () => {
    expect(KEY_SIGNATURES.map((key) => key.name)).toContain('C');
    expect(KEY_SIGNATURES.map((key) => key.name)).toContain('F#');
    expect(KEY_SIGNATURES.map((key) => key.name)).toContain('Am');
    expect(KEY_SIGNATURES).toHaveLength(30);
    expect(isKeySignatureName('G')).toBe(true);
    expect(isKeySignatureName('Am')).toBe(true);
    expect(isKeySignatureName('H')).toBe(false);

    expect(keySignatureAccidental('C', 'F')).toBeUndefined();
    expect(keySignatureAccidental('G', 'F')).toBe('#');
    expect(keySignatureAccidental('G', 'C')).toBeUndefined();
    expect(keySignatureAccidental('D', 'F')).toBe('#');
    expect(keySignatureAccidental('D', 'C')).toBe('#');
    expect(keySignatureAccidental('F', 'B')).toBe('b');
    expect(keySignatureAccidental('Bb', 'B')).toBe('b');
    expect(keySignatureAccidental('Bb', 'E')).toBe('b');
    expect(keySignatureAccidental('Cb', 'F')).toBe('b');
    expect(keySignatureAccidental('Am', 'F')).toBeUndefined();
    expect(keySignatureAccidental('Em', 'F')).toBe('#');
    expect(keySignatureAccidental('Dm', 'B')).toBe('b');
    expect(keySignatureVexflowSpec('Em')).toBe('G');
    expect(keySignatureVexflowSpec('Ebm')).toBe('Gb');
  });
});

describe('instrument range profiles', () => {
  it('uses valid supported ranges and can identify an active profile', () => {
    expect(INSTRUMENT_PROFILES.length).toBeGreaterThanOrEqual(5);
    for (const profile of INSTRUMENT_PROFILES) {
      expect(isValidRange(profile.range)).toBe(true);
    }

    expect(instrumentProfileId('bass', { min: -4, max: 10 })).toBe('cello');
    expect(instrumentProfileId('treble', { min: -2, max: 12 })).toBe('violin');
    expect(instrumentProfileId('treble', { min: 0, max: 8 })).toBeNull();
  });
});

describe('transposition', () => {
  it('transposes written notes to concert pitch', () => {
    expect(transposeNote({ letter: 'C', octave: 4 }, -2)).toEqual({
      letter: 'A',
      accidental: '#',
      octave: 3,
    });
    expect(transposeNote({ letter: 'C', octave: 4 }, 2)).toEqual({
      letter: 'D',
      octave: 4,
    });
    expect(transposeNote({ letter: 'C', octave: 4 }, -14)).toEqual({
      letter: 'A',
      accidental: '#',
      octave: 2,
    });
    expect(transposeNote({ letter: 'C', octave: 4 }, 0)).toEqual({
      letter: 'C',
      octave: 4,
    });
  });

  it('accepts only supported transposition offsets', () => {
    expect(TRANSPOSITION_OPTIONS.map((option) => option.semitones)).toEqual([
      0, -2, -9, -7, -3, -14,
    ]);
    expect(isTranspositionSemitones(-2)).toBe(true);
    expect(isTranspositionSemitones(0)).toBe(true);
    expect(isTranspositionSemitones(-5)).toBe(false);
    expect(isTranspositionSemitones('2')).toBe(false);
  });
});

describe('VexFlow rendering agreement', () => {
  const clefForVexFlow = (clef: Clef) => clef;

  it('accepts every supported key signature and accidental sign', () => {
    for (const key of KEY_SIGNATURES) {
      const stave = new Stave(0, 0, 400);
      expect(() => stave.addKeySignature(key.vexflowSpec)).not.toThrow();
    }
    expect(() => new Accidental('n')).not.toThrow();
  });

  it.each(['treble', 'bass'] as const)(
    'maps every %s staff position to the same line VexFlow uses',
    (clef) => {
      for (let position = MIN_STAFF_POSITION; position <= MAX_STAFF_POSITION; position += 1) {
        const note = noteAtStaffPosition(position, clef);
        const staveNote = new StaveNote({
          keys: [`${note.letter.toLowerCase()}/${note.octave}`],
          duration: 'q',
          clef: clefForVexFlow(clef),
        });
        const line = staveNote.getKeyProps()[0]?.line;
        // VexFlow line 1 is the bottom staff line; each diatonic step is 0.5 line.
        expect(line).toBe(1 + position / 2);
      }
    },
  );
});
