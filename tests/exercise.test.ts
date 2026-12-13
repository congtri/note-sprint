import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EXERCISE_CONFIG,
  SEQUENCE_CHOICE_LIMIT,
  buildSequenceChoiceNotes,
  createNoteSequence,
  createQuestionGenerator,
  createWorksheetQuestions,
  isAnswerCorrect,
  isSessionComplete,
  parseNoteAnswer,
  parseNoteSequence,
  summarizeResults,
  type QuestionResult,
} from '../src/domain/exercise';
import { staffPositionOf, keySignatureAccidental, type Note } from '../src/domain/notes';

function seededRng(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('question generation', () => {
  it('generates only notes for the selected clef and range', () => {
    const generator = createQuestionGenerator(
      {
        ...DEFAULT_EXERCISE_CONFIG,
        clefMode: 'treble',
        noteRange: { min: 0, max: 8 },
      },
      seededRng(1),
    );

    for (let index = 0; index < 50; index += 1) {
      const question = generator.next();
      expect(question.clef).toBe('treble');
      expect(question.staffPosition).toBeGreaterThanOrEqual(0);
      expect(question.staffPosition).toBeLessThanOrEqual(8);
      expect(staffPositionOf(question.note, 'treble')).toBe(question.staffPosition);
    }
  });

  it('includes both clefs when "both" is selected', () => {
    const generator = createQuestionGenerator(
      { ...DEFAULT_EXERCISE_CONFIG, clefMode: 'both' },
      seededRng(2),
    );
    const clefs = new Set<string>();
    for (let index = 0; index < 40; index += 1) {
      clefs.add(generator.next().clef);
    }
    expect(clefs).toEqual(new Set(['treble', 'bass']));
  });

  it('keeps target distribution balanced across full cycles', () => {
    const generator = createQuestionGenerator(
      { ...DEFAULT_EXERCISE_CONFIG, clefMode: 'both', noteRange: { min: 0, max: 8 } },
      seededRng(3),
    );

    const counts = new Map<string, number>();
    const total = 18 * 25;
    for (let index = 0; index < total; index += 1) {
      const question = generator.next();
      const key = `${question.clef}:${question.staffPosition}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    expect(counts.size).toBe(18);
    const values = [...counts.values()];
    expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(1);
  });

  it('does not repeat the same target on consecutive questions when it can avoid it', () => {
    const generator = createQuestionGenerator(
      { ...DEFAULT_EXERCISE_CONFIG, clefMode: 'both' },
      seededRng(4),
    );
    let previous: string | null = null;
    for (let index = 0; index < 300; index += 1) {
      const question = generator.next();
      const key = `${question.clef}:${question.staffPosition}`;
      expect(key).not.toBe(previous);
      previous = key;
    }
  });

  it('respects explicit targets for weak-note practice', () => {
    const generator = createQuestionGenerator(
      {
        ...DEFAULT_EXERCISE_CONFIG,
        clefMode: 'both',
        targets: [
          { clef: 'treble', staffPosition: 0 },
          { clef: 'bass', staffPosition: 4 },
        ],
      },
      seededRng(5),
    );

    for (let index = 0; index < 20; index += 1) {
      const question = generator.next();
      const key = `${question.clef}:${question.staffPosition}`;
      expect(['treble:0', 'bass:4']).toContain(key);
    }
  });

  it('offers six unique choices including the correct note', () => {
    const generator = createQuestionGenerator(
      { ...DEFAULT_EXERCISE_CONFIG, clefMode: 'both' },
      seededRng(7),
    );

    for (let index = 0; index < 30; index += 1) {
      const question = generator.next();
      const keys = question.choices.map((note) => `${note.letter}${note.octave}`);
      expect(question.choices).toHaveLength(6);
      expect(new Set(keys).size).toBe(6);
      expect(keys).toContain(`${question.note.letter}${question.note.octave}`);
    }
  });

  it('throws when no valid notes can be generated', () => {
    expect(() =>
      createQuestionGenerator({
        ...DEFAULT_EXERCISE_CONFIG,
        noteRange: { min: 5, max: 2 },
      }),
    ).toThrow(/no notes/i);
  });

  it('builds a printable worksheet from the current setup', () => {
    const questions = createWorksheetQuestions(
      {
        ...DEFAULT_EXERCISE_CONFIG,
        clefMode: 'bass',
        noteRange: { min: 0, max: 4 },
        accidentalMode: 'mixed',
        targets: [{ clef: 'treble', staffPosition: 0 }],
      },
      12,
      seededRng(11),
    );

    expect(questions).toHaveLength(12);
    for (const question of questions) {
      expect(question.clef).toBe('bass');
      expect(question.note.accidental ?? 'natural').toMatch(/^(natural|[#b])$/);
      expect(question.choices).toHaveLength(6);
    }
  });

  it('creates a short single-clef melody and parses ordered answers', () => {
    const sequence = createNoteSequence(
      {
        ...DEFAULT_EXERCISE_CONFIG,
        clefMode: 'both',
        noteRange: { min: 0, max: 8 },
        keySignature: 'G',
      },
      3,
      seededRng(13),
    );

    expect(['treble', 'bass']).toContain(sequence.clef);
    expect(sequence.notes).toHaveLength(3);
    for (const note of sequence.notes) {
      expect(staffPositionOf(note, sequence.clef)).toBeGreaterThanOrEqual(0);
      expect(staffPositionOf(note, sequence.clef)).toBeLessThanOrEqual(8);
      expect(note.accidental).toBe(
        keySignatureAccidental('G', note.letter),
      );
    }

    expect(parseNoteSequence('C4 e4 G#4', 4)).toEqual([
      { letter: 'C', octave: 4 },
      { letter: 'E', octave: 4 },
      { letter: 'G', accidental: '#', octave: 4 },
      null,
    ]);
    expect(parseNoteSequence('   ', 2)).toEqual([null, null]);
  });

  it('offers every note from the melody in the picker pool', () => {
    const config = {
      ...DEFAULT_EXERCISE_CONFIG,
      clefMode: 'treble' as const,
      noteRange: { min: 0, max: 8 },
      accidentalMode: 'sharps' as const,
    };
    const sequence = createNoteSequence(config, 4, seededRng(21));
    const pool = buildSequenceChoiceNotes(config, sequence.clef, sequence.notes);

    expect(pool.length).toBeGreaterThan(0);
    expect(pool.length).toBeLessThanOrEqual(SEQUENCE_CHOICE_LIMIT);
    for (const note of sequence.notes) {
      expect(pool).toContainEqual(note);
    }
  });

  it('caps the picker at 12 buttons while keeping the sequence notes', () => {
    const config = {
      ...DEFAULT_EXERCISE_CONFIG,
      clefMode: 'treble' as const,
      noteRange: { min: -4, max: 12 },
      accidentalMode: 'mixed' as const,
    };
    const sequence = createNoteSequence(config, 3, seededRng(7));
    const pool = buildSequenceChoiceNotes(config, sequence.clef, sequence.notes);

    expect(SEQUENCE_CHOICE_LIMIT).toBe(12);
    expect(pool.length).toBe(SEQUENCE_CHOICE_LIMIT);
    for (const note of sequence.notes) {
      expect(pool).toContainEqual(note);
    }
  });

  it('mixes naturals with sharps, flats or both according to the accidental mode', () => {
    for (const [mode, expected] of [
      ['sharps', '#'],
      ['flats', 'b'],
    ] as const) {
      const generator = createQuestionGenerator(
        { ...DEFAULT_EXERCISE_CONFIG, accidentalMode: mode },
        seededRng(9),
      );
      const seen = new Set<string>();
      for (let index = 0; index < 40; index += 1) {
        const question = generator.next();
        expect([undefined, expected]).toContain(question.note.accidental);
        seen.add(question.note.accidental ?? 'natural');
        for (const choice of question.choices) {
          expect([undefined, expected]).toContain(choice.accidental);
        }
        const keys = question.choices.map(
          (choice) => `${choice.letter}${choice.accidental ?? ''}${choice.octave}`,
        );
        expect(new Set(keys).size).toBe(6);
        expect(keys).toContain(
          `${question.note.letter}${question.note.accidental ?? ''}${question.note.octave}`,
        );
      }
      expect(seen).toContain('natural');
      expect(seen).toContain(expected);
    }
  });

  it('keeps the accidental on explicit targets', () => {
    const generator = createQuestionGenerator(
      {
        ...DEFAULT_EXERCISE_CONFIG,
        targets: [{ clef: 'treble', staffPosition: 0, accidental: 'b' }],
      },
      seededRng(10),
    );

    for (let index = 0; index < 10; index += 1) {
      const question = generator.next();
      expect(question.note).toEqual({ letter: 'E', octave: 4, accidental: 'b' });
    }
  });

  it('applies a key signature to notes and choices', () => {
    const generator = createQuestionGenerator(
      {
        ...DEFAULT_EXERCISE_CONFIG,
        clefMode: 'treble',
        noteRange: { min: 0, max: 8 },
        keySignature: 'G',
      },
      seededRng(12),
    );

    let sawSharp = false;
    for (let index = 0; index < 40; index += 1) {
      const question = generator.next();
      expect(question.note.accidental).toBe(
        keySignatureAccidental('G', question.note.letter),
      );
      if (question.note.accidental === '#') sawSharp = true;
      for (const choice of question.choices) {
        expect(choice.accidental).toBe(
          keySignatureAccidental('G', choice.letter),
        );
      }
    }
    expect(sawSharp).toBe(true);
  });
});

describe('answer parsing and validation', () => {
  it('accepts note names with octaves case-insensitively', () => {
    expect(parseNoteAnswer('a4')).toEqual({ letter: 'A', octave: 4 });
    expect(parseNoteAnswer(' g2 ')).toEqual({ letter: 'G', octave: 2 });
    expect(parseNoteAnswer('C5')).toEqual({ letter: 'C', octave: 5 });
  });

  it('parses sharps and flats with an octave', () => {
    expect(parseNoteAnswer('c#4')).toEqual({ letter: 'C', accidental: '#', octave: 4 });
    expect(parseNoteAnswer('Db4')).toEqual({ letter: 'D', accidental: 'b', octave: 4 });
    expect(parseNoteAnswer('F♯4')).toBeNull();
  });

  it('rejects input without a valid octave', () => {
    expect(parseNoteAnswer('')).toBeNull();
    expect(parseNoteAnswer('A')).toBeNull();
    expect(parseNoteAnswer('H4')).toBeNull();
    expect(parseNoteAnswer('C10')).toBeNull();
    expect(parseNoteAnswer('AB')).toBeNull();
  });

  it('checks both the note letter and the octave', () => {
    const generator = createQuestionGenerator(DEFAULT_EXERCISE_CONFIG, seededRng(6));
    const question = generator.next();

    expect(isAnswerCorrect(question, question.note)).toBe(true);
    expect(
      isAnswerCorrect(question, {
        letter: question.note.letter,
        octave: question.note.octave + 1,
      }),
    ).toBe(false);
    const wrongLetter: Note = {
      letter: question.note.letter === 'A' ? 'B' : 'A',
      octave: question.note.octave,
    };
    expect(isAnswerCorrect(question, wrongLetter)).toBe(false);
  });
});

describe('session scoring', () => {
  const makeResult = (isCorrect: boolean, responseTimeMs: number): QuestionResult => ({
    question: {
      id: `${isCorrect}-${responseTimeMs}`,
      clef: 'treble',
      note: { letter: 'C', octave: 4 },
      staffPosition: -2,
      choices: [
        { letter: 'C', octave: 4 },
        { letter: 'D', octave: 4 },
      ],
    },
    userAnswer: { letter: isCorrect ? 'C' : 'D', octave: 4 },
    isCorrect,
    responseTimeMs,
    answeredAt: new Date().toISOString(),
    timedOut: false,
  });

  it('computes accuracy, average response time and longest streak', () => {
    const summary = summarizeResults([
      makeResult(true, 1000),
      makeResult(true, 2000),
      makeResult(false, 3000),
      makeResult(true, 4000),
      makeResult(true, 1000),
      makeResult(true, 3000),
    ]);

    expect(summary.answeredCount).toBe(6);
    expect(summary.correctCount).toBe(5);
    expect(summary.accuracy).toBe(0.8333);
    expect(summary.averageResponseTimeMs).toBe(2333);
    expect(summary.longestStreak).toBe(3);
  });

  it('handles an empty result list', () => {
    expect(summarizeResults([])).toEqual({
      answeredCount: 0,
      correctCount: 0,
      accuracy: 0,
      averageResponseTimeMs: 0,
      longestStreak: 0,
    });
  });

  it('detects completion only for finite question counts', () => {
    expect(isSessionComplete(10, 9)).toBe(false);
    expect(isSessionComplete(10, 10)).toBe(true);
    expect(isSessionComplete(10, 11)).toBe(true);
    expect(isSessionComplete('unlimited', 500)).toBe(false);
  });
});
