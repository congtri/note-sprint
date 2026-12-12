import {
  DEFAULT_NOTE_RANGE,
  MAX_STAFF_POSITION,
  MIN_STAFF_POSITION,
  clefsForMode,
  isSupportedStaffPosition,
  noteAtStaffPosition,
  notesEqual,
  positionsInRange,
  type Clef,
  type ClefMode,
  type Note,
  type NoteLetter,
  type NoteRange,
} from './notes';

export type QuestionCount = 10 | 20 | 50 | 'unlimited';
export type AnswerMode = 'multiple-choice' | 'keyboard';

export const QUESTION_COUNT_OPTIONS: readonly QuestionCount[] = [10, 20, 50, 'unlimited'];
export const ANSWER_MODES: readonly AnswerMode[] = ['multiple-choice', 'keyboard'];

export interface ExerciseTarget {
  clef: Clef;
  staffPosition: number;
}

export interface ExerciseConfig {
  clefMode: ClefMode;
  noteRange: NoteRange;
  questionCount: QuestionCount;
  answerMode: AnswerMode;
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
  userAnswer: Note;
  isCorrect: boolean;
  responseTimeMs: number;
  answeredAt: string;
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
      const key = `${target.clef}:${target.staffPosition}`;
      if (seen.has(key)) continue;
      seen.add(key);
      targets.push({ clef: target.clef, staffPosition: target.staffPosition });
    }
    if (targets.length > 0) return targets;
  }

  const positions = positionsInRange(config.noteRange);
  return clefsForMode(config.clefMode).flatMap((clef) =>
    positions.map((staffPosition) => ({ clef, staffPosition })),
  );
}

export interface QuestionGenerator {
  next(): Question;
  /** Total number of distinct targets in one balanced cycle. */
  readonly poolSize: number;
}

function noteKey(note: Note): string {
  return `${note.letter}${note.octave}`;
}

/**
 * Builds six multiple-choice options: the correct note plus nearby notes for
 * the same clef. Notes inside the configured range are preferred, with notes
 * from the rest of the staff filling in when the range is narrow.
 */
function buildChoices(
  correct: Note,
  clef: Clef,
  config: ExerciseConfig,
  rng: Rng,
): Note[] {
  const inRange = positionsInRange(config.noteRange).map((position) =>
    noteAtStaffPosition(position, clef),
  );
  const allPositions: number[] = [];
  for (let position = MIN_STAFF_POSITION; position <= MAX_STAFF_POSITION; position += 1) {
    allPositions.push(position);
  }
  const fallback = allPositions.map((position) => noteAtStaffPosition(position, clef));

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

  const keyOf = (target: ExerciseTarget) => `${target.clef}:${target.staffPosition}`;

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
      const note = noteAtStaffPosition(target.staffPosition, target.clef);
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

/** Accepts a note name with octave, case-insensitive (for example "a4"). */
export function parseNoteAnswer(raw: string): Note | null {
  const match = /^\s*([A-Ga-g])([0-9])\s*$/.exec(raw);
  if (!match) return null;
  return {
    letter: (match[1] as string).toUpperCase() as NoteLetter,
    octave: Number(match[2]),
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
