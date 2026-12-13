import {
  DEFAULT_NOTE_RANGE,
  MAX_STAFF_POSITION,
  MIN_STAFF_POSITION,
  applyAccidental,
  clefsForMode,
  isAccidental,
  isSupportedStaffPosition,
  keySignatureAccidental,
  noteAtStaffPosition,
  notesEqual,
  positionsInRange,
  type Accidental,
  type Clef,
  type ClefMode,
  type KeySignatureName,
  type Note,
  type NoteLetter,
  type NoteRange,
} from './notes';

export type QuestionCount = 10 | 20 | 50 | 'unlimited';
export type AnswerMode = 'multiple-choice' | 'keyboard' | 'listening';
/** Seconds allowed per question. 0 means untimed practice. */
export type TimeLimitSec = 0 | 5 | 10 | 15 | 30;
/** A fixed question set or as many questions as possible before time runs out. */
export type SessionMode = 'questions' | 'time-attack';
export type SessionDurationSec = 30 | 60 | 120;
export type AccidentalMode = 'none' | 'sharps' | 'flats' | 'mixed';

export const QUESTION_COUNT_OPTIONS: readonly QuestionCount[] = [10, 20, 50, 'unlimited'];
export const ANSWER_MODES: readonly AnswerMode[] = ['multiple-choice', 'keyboard', 'listening'];
export const TIME_LIMIT_OPTIONS: readonly TimeLimitSec[] = [0, 5, 10, 15, 30];
export const SESSION_MODES: readonly SessionMode[] = ['questions', 'time-attack'];
export const SESSION_DURATION_OPTIONS: readonly SessionDurationSec[] = [30, 60, 120];
export const ACCIDENTAL_MODES: readonly AccidentalMode[] = [
  'none',
  'sharps',
  'flats',
  'mixed',
];

/** Accidentals to try for each staff position. `undefined` means natural. */
export function accidentalsForMode(mode: AccidentalMode): Array<Accidental | undefined> {
  if (mode === 'sharps') return [undefined, '#'];
  if (mode === 'flats') return [undefined, 'b'];
  if (mode === 'mixed') return [undefined, '#', 'b'];
  return [undefined];
}

export interface ExerciseTarget {
  clef: Clef;
  staffPosition: number;
  accidental?: Accidental;
}

export interface ExerciseConfig {
  clefMode: ClefMode;
  noteRange: NoteRange;
  questionCount: QuestionCount;
  answerMode: AnswerMode;
  /** Seconds allowed per question; 0 means untimed. */
  timeLimitSec: TimeLimitSec;
  /** Fixed question set (default) or a timed sprint. */
  sessionMode: SessionMode;
  /** Sprint length, used only when sessionMode is 'time-attack'. */
  sessionDurationSec: SessionDurationSec;
  /** Whether generated notes include sharps, flats or both. */
  accidentalMode: AccidentalMode;
  /** Key signature applied to the staff; C major means no key accidentals. */
  keySignature: KeySignatureName;
  /** Written-to-concert semitone offset for playback and pitch checks. */
  transposition: number;
  /**
   * Optional explicit targets (for example weak-note practice). When present
   * and valid, these are used instead of expanding clefMode/noteRange.
   */
  targets?: ExerciseTarget[];
}

export interface Question {
  id: string;
  clef: Clef;
  note: Note;
  /** Diatonic steps above the bottom staff line. */
  staffPosition: number;
  /** Multiple-choice options, including the correct note. */
  choices: Note[];
}

export interface QuestionResult {
  question: Question;
  /** Null when the per-question time limit expired before an answer. */
  userAnswer: Note | null;
  isCorrect: boolean;
  responseTimeMs: number;
  answeredAt: string;
  timedOut: boolean;
}

export interface SessionSummary {
  answeredCount: number;
  correctCount: number;
  /** Fraction between 0 and 1, rounded to 4 decimal places. */
  accuracy: number;
  averageResponseTimeMs: number;
  longestStreak: number;
}

export const DEFAULT_EXERCISE_CONFIG: ExerciseConfig = {
  clefMode: 'treble',
  noteRange: DEFAULT_NOTE_RANGE,
  questionCount: 20,
  answerMode: 'multiple-choice',
  timeLimitSec: 0,
  sessionMode: 'questions',
  sessionDurationSec: 60,
  accidentalMode: 'none',
  keySignature: 'C',
  transposition: 0,
};

export type Rng = () => number;

export function createId(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = copy[i] as T;
    const b = copy[j] as T;
    copy[i] = b;
    copy[j] = a;
  }
  return copy;
}

/** All valid (clef, staff position) pairs for a configuration. */
export function buildTargetPool(config: ExerciseConfig): ExerciseTarget[] {
  if (config.targets && config.targets.length > 0) {
    const seen = new Set<string>();
    const targets: ExerciseTarget[] = [];
    for (const target of config.targets) {
      if (!isSupportedStaffPosition(target.staffPosition)) continue;
      if (target.accidental !== undefined && !isAccidental(target.accidental)) continue;
      const key = `${target.clef}:${target.staffPosition}:${target.accidental ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      targets.push({
        clef: target.clef,
        staffPosition: target.staffPosition,
        ...(target.accidental ? { accidental: target.accidental } : {}),
      });
    }
    if (targets.length > 0) return targets;
  }

  const positions = positionsInRange(config.noteRange);
  const clefs = clefsForMode(config.clefMode);

  if (config.keySignature !== 'C') {
    return clefs.flatMap((clef) =>
      positions.map((staffPosition) => {
        const base = noteAtStaffPosition(staffPosition, clef);
        const accidental = keySignatureAccidental(config.keySignature, base.letter);
        return {
          clef,
          staffPosition,
          ...(accidental ? { accidental } : {}),
        };
      }),
    );
  }

  const accidentals = accidentalsForMode(config.accidentalMode);
  return clefs.flatMap((clef) =>
    positions.flatMap((staffPosition) =>
      accidentals.map((accidental) => ({
        clef,
        staffPosition,
        ...(accidental ? { accidental } : {}),
      })),
    ),
  );
}

export interface QuestionGenerator {
  next(): Question;
  /** Total number of distinct targets in one balanced cycle. */
  readonly poolSize: number;
}

function noteKey(note: Note): string {
  return `${note.letter}${note.accidental ?? ''}${note.octave}`;
}

/**
 * Builds six multiple-choice options: the correct note plus nearby notes for
 * the same clef, following the configured accidental mode.
 */
function buildChoices(
  correct: Note,
  clef: Clef,
  config: ExerciseConfig,
  rng: Rng,
): Note[] {
  const accidentals = accidentalsForMode(config.accidentalMode);
  const notesForPositions = (positions: number[]): Note[] =>
    positions.flatMap((position) => {
      const base = noteAtStaffPosition(position, clef);
      if (config.keySignature !== 'C') {
        return [
          applyAccidental(
            base,
            keySignatureAccidental(config.keySignature, base.letter),
          ),
        ];
      }
      return accidentals.map((accidental) => applyAccidental(base, accidental));
    });

  const inRange = notesForPositions(positionsInRange(config.noteRange));
  const allPositions: number[] = [];
  for (let position = MIN_STAFF_POSITION; position <= MAX_STAFF_POSITION; position += 1) {
    allPositions.push(position);
  }
  const fallback = notesForPositions(allPositions);

  const seen = new Set([noteKey(correct)]);
  const distractors: Note[] = [];
  for (const note of [...shuffle(inRange, rng), ...shuffle(fallback, rng)]) {
    const key = noteKey(note);
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(note);
    if (distractors.length >= 5) break;
  }

  return shuffle([correct, ...distractors], rng);
}

/**
 * Generates questions from a shuffled bag ("deck") so that over any full cycle
 * every target appears exactly once. This prevents the short-term bias that
 * naive random sampling can produce, while still being random in order.
 */
export function createQuestionGenerator(
  config: ExerciseConfig,
  rng: Rng = Math.random,
): QuestionGenerator {
  const pool = buildTargetPool(config);
  if (pool.length === 0) {
    throw new Error('Cannot generate questions: the selected range contains no notes.');
  }

  let bag: ExerciseTarget[] = [];
  let lastKey: string | null = null;

  const keyOf = (target: ExerciseTarget) =>
    `${target.clef}:${target.staffPosition}:${target.accidental ?? ''}`;

  const refill = () => {
    bag = shuffle(pool, rng);
    // Avoid an immediate repeat across the bag boundary.
    if (bag.length > 1 && keyOf(bag[0] as ExerciseTarget) === lastKey) {
      const swapIndex = 1 + Math.floor(rng() * (bag.length - 1));
      const first = bag[0] as ExerciseTarget;
      bag[0] = bag[swapIndex] as ExerciseTarget;
      bag[swapIndex] = first;
    }
  };

  return {
    poolSize: pool.length,
    next(): Question {
      if (bag.length === 0) refill();
      const target = bag.pop() as ExerciseTarget;
      lastKey = keyOf(target);
      const note = applyAccidental(
        noteAtStaffPosition(target.staffPosition, target.clef),
        target.accidental,
      );
      return {
        id: createId(),
        clef: target.clef,
        staffPosition: target.staffPosition,
        note,
        choices: buildChoices(note, target.clef, config, rng),
      };
    },
  };
}

/**
 * Builds a fixed worksheet from the current setup. Targets (weak-note focus)
 * are intentionally ignored so a worksheet always covers the chosen range.
 */
export function createWorksheetQuestions(
  config: ExerciseConfig,
  count = 20,
  rng: Rng = Math.random,
): Question[] {
  const safeCount = Math.max(1, Math.min(50, Math.round(count)));
  const generator = createQuestionGenerator(
    { ...config, questionCount: 'unlimited', targets: undefined },
    rng,
  );
  return Array.from({ length: safeCount }, () => generator.next());
}

export interface NoteSequence {
  clef: Clef;
  notes: Note[];
}

/**
 * Short melody-reading drill: all notes share one clef so they can be drawn
 * on a single staff. Rhythm is not part of this drill yet.
 */
export function createNoteSequence(
  config: ExerciseConfig,
  length = 3,
  rng: Rng = Math.random,
): NoteSequence {
  const safeLength = Math.max(2, Math.min(8, Math.round(length)));
  const clef: Clef =
    config.clefMode === 'both'
      ? rng() < 0.5
        ? 'treble'
        : 'bass'
      : config.clefMode;
  const generator = createQuestionGenerator(
    {
      ...config,
      clefMode: clef,
      questionCount: 'unlimited',
      sessionMode: 'questions',
      targets: undefined,
    },
    rng,
  );
  return {
    clef,
    notes: Array.from({ length: safeLength }, () => generator.next().note),
  };
}

/** Maximum number of answer buttons shown in the melody-reading picker. */
export const SEQUENCE_CHOICE_LIMIT = 12;

/**
 * Notes the learner can pick from when answering a single-clef sequence.
 * Mirrors the pool used by createNoteSequence so every shown note is available,
 * but caps the picker at SEQUENCE_CHOICE_LIMIT buttons. The notes that actually
 * appear in the sequence are always kept; the remaining slots are filled with
 * notes spread evenly across the configured range.
 */
export function buildSequenceChoiceNotes(
  config: ExerciseConfig,
  clef: Clef,
  sequenceNotes: readonly Note[] = [],
): Note[] {
  const notes: Note[] = [];
  const seen = new Set<string>();

  const add = (note: Note) => {
    const key = noteKey(note);
    if (seen.has(key)) return;
    seen.add(key);
    notes.push(note);
  };

  for (const staffPosition of positionsInRange(config.noteRange)) {
    const base = noteAtStaffPosition(staffPosition, clef);
    if (config.keySignature !== 'C') {
      add(
        applyAccidental(
          base,
          keySignatureAccidental(config.keySignature, base.letter),
        ),
      );
      continue;
    }
    for (const accidental of accidentalsForMode(config.accidentalMode)) {
      add(applyAccidental(base, accidental));
    }
  }

  if (notes.length <= SEQUENCE_CHOICE_LIMIT) return notes;

  const chosen = new Set<string>();
  for (const note of sequenceNotes) {
    const key = noteKey(note);
    if (seen.has(key)) chosen.add(key);
  }

  const candidates = notes.filter((note) => !chosen.has(noteKey(note)));
  const remaining = SEQUENCE_CHOICE_LIMIT - chosen.size;
  for (let index = 0; index < remaining; index += 1) {
    const pick = candidates[Math.floor((index * candidates.length) / remaining)];
    if (pick) chosen.add(noteKey(pick));
  }

  return notes.filter((note) => chosen.has(noteKey(note)));
}

/** Parses whitespace-separated answers into a fixed-length slot list. */
export function parseNoteSequence(
  raw: string,
  length: number,
): Array<Note | null> {
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  return Array.from({ length }, (_, index) =>
    parts[index] ? parseNoteAnswer(parts[index] as string) : null,
  );
}

/** Accepts a note name with octave, case-insensitive (for example "a4", "C#4", "Db4"). */
export function parseNoteAnswer(raw: string): Note | null {
  const match = /^\s*([A-Ga-g])([#b]?)([0-9])\s*$/.exec(raw);
  if (!match) return null;
  return {
    letter: (match[1] as string).toUpperCase() as NoteLetter,
    ...(match[2] === '#' || match[2] === 'b'
      ? { accidental: match[2] as Accidental }
      : {}),
    octave: Number(match[3]),
  };
}

export function isAnswerCorrect(question: Question, answer: Note): boolean {
  return notesEqual(question.note, answer);
}

export function isSessionComplete(questionCount: QuestionCount, answeredCount: number): boolean {
  return questionCount !== 'unlimited' && answeredCount >= questionCount;
}

export function summarizeResults(results: readonly QuestionResult[]): SessionSummary {
  const answeredCount = results.length;
  const correctCount = results.filter((result) => result.isCorrect).length;

  let longestStreak = 0;
  let currentStreak = 0;
  let totalResponseTime = 0;
  for (const result of results) {
    totalResponseTime += result.responseTimeMs;
    if (result.isCorrect) {
      currentStreak += 1;
      longestStreak = Math.max(longestStreak, currentStreak);
    } else {
      currentStreak = 0;
    }
  }

  return {
    answeredCount,
    correctCount,
    accuracy: answeredCount === 0 ? 0 : Math.round((correctCount / answeredCount) * 10000) / 10000,
    averageResponseTimeMs:
      answeredCount === 0 ? 0 : Math.round(totalResponseTime / answeredCount),
    longestStreak,
  };
}
