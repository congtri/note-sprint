import { noteFromMidi, type Note } from '../domain/notes';

export interface PitchReading {
  frequency: number;
  /** Nearest MIDI note number. */
  midi: number;
  /** Offset from the nearest equal-tempered note, in cents (−50…50). */
  cents: number;
  note: Note;
}

const MIN_FREQUENCY = 60;
const MAX_FREQUENCY = 1200;
const MIN_RMS = 0.008;
const MIN_CORRELATION = 0.5;


/**
 * Monophonic autocorrelation pitch detector. It is deliberately simple and
 * dependency-free: good enough for a steady sung/played note in a quiet room.
 */
export function detectPitch(
  buffer: Float32Array,
  sampleRate: number,
): number | null {
  if (buffer.length < 64 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return null;
  }

  let mean = 0;
  for (let index = 0; index < buffer.length; index += 1) {
    mean += buffer[index] as number;
  }
  mean /= buffer.length;

  const centered = new Float32Array(buffer.length);
  let energy = 0;
  for (let index = 0; index < buffer.length; index += 1) {
    const value = (buffer[index] as number) - mean;
    centered[index] = value;
    energy += value * value;
  }
  if (Math.sqrt(energy / buffer.length) < MIN_RMS) return null;

  const minLag = Math.max(2, Math.floor(sampleRate / MAX_FREQUENCY));
  const maxLag = Math.min(
    buffer.length - 2,
    Math.ceil(sampleRate / MIN_FREQUENCY),
  );
  if (maxLag <= minLag) return null;

  const correlations = new Float32Array(maxLag + 1);
  let bestLag = -1;
  let bestCorrelation = 0;

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let sum = 0;
    let energyA = 0;
    let energyB = 0;
    const count = buffer.length - lag;
    for (let index = 0; index < count; index += 1) {
      const a = centered[index] as number;
      const b = centered[index + lag] as number;
      sum += a * b;
      energyA += a * a;
      energyB += b * b;
    }
    const correlation = sum / Math.sqrt(energyA * energyB || 1);
    correlations[lag] = correlation;
    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestLag = lag;
    }
  }

  if (bestLag < 0 || bestCorrelation < MIN_CORRELATION) return null;

  // Prefer the shortest strong period so a rich harmonic does not get
  // reported as a note one octave too low.
  let chosenLag = bestLag;
  for (let lag = minLag + 1; lag < bestLag; lag += 1) {
    const previous = correlations[lag - 1] as number;
    const current = correlations[lag] as number;
    const next = correlations[lag + 1] as number;
    if (
      current > previous &&
      current >= next &&
      current >= bestCorrelation * 0.85
    ) {
      chosenLag = lag;
      break;
    }
  }

  let refinedLag = chosenLag;
  if (chosenLag > minLag && chosenLag < maxLag) {
    const previous = correlations[chosenLag - 1] as number;
    const current = correlations[chosenLag] as number;
    const next = correlations[chosenLag + 1] as number;
    const denominator = previous - 2 * current + next;
    if (Math.abs(denominator) > 1e-8) {
      refinedLag += (previous - next) / (2 * denominator);
    }
  }

  const frequency = sampleRate / refinedLag;
  if (
    !Number.isFinite(frequency) ||
    frequency < MIN_FREQUENCY ||
    frequency > MAX_FREQUENCY
  ) {
    return null;
  }
  return frequency;
}

/** Converts a detected frequency to the nearest note and cents offset. */
export function frequencyToReading(frequency: number): PitchReading | null {
  if (!Number.isFinite(frequency) || frequency <= 0) return null;
  const midiFloat = 69 + 12 * Math.log2(frequency / 440);
  const midi = Math.round(midiFloat);
  return {
    frequency,
    midi,
    cents: (midiFloat - midi) * 100,
    note: noteFromMidi(midi),
  };
}
