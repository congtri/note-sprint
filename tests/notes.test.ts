import { describe, expect, it } from 'vitest';
import { StaveNote } from 'vexflow/bravura';
import {
  MAX_STAFF_POSITION,
  MIN_STAFF_POSITION,
  clefsForMode,
  formatStaffPosition,
  noteAtStaffPosition,
  noteFrequency,
  noteToMidi,
  staffPositionOf,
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

describe('VexFlow rendering agreement', () => {
  const clefForVexFlow = (clef: Clef) => clef;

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
