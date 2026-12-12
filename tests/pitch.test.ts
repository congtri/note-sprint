import { describe, expect, it } from 'vitest';
import { noteFromMidi } from '../src/domain/notes';
import {
  detectPitch,
  frequencyToReading,
} from '../src/ui/pitchDetection';

function makeTone(
  frequency: number,
  sampleRate = 44100,
  length = 2048,
  amplitude = 0.4,
): Float32Array {
  const buffer = new Float32Array(length);
  for (let index = 0; index < length; index += 1) {
    buffer[index] =
      amplitude * Math.sin((2 * Math.PI * frequency * index) / sampleRate);
  }
  return buffer;
}

describe('pitch detection', () => {
  it('finds the fundamental of a steady sine tone', () => {
    const frequency = detectPitch(makeTone(440), 44100);
    expect(frequency).not.toBeNull();
    expect(Math.abs((frequency ?? 0) - 440)).toBeLessThan(3);
  });

  it('finds lower and higher notes in the supported range', () => {
    const low = detectPitch(makeTone(110), 44100);
    expect(Math.abs((low ?? 0) - 110)).toBeLessThan(2);

    const high = detectPitch(makeTone(880), 44100);
    expect(Math.abs((high ?? 0) - 880)).toBeLessThan(8);
  });

  it('prefers the fundamental when harmonics are present', () => {
    const sampleRate = 44100;
    const length = 2048;
    const buffer = new Float32Array(length);
    for (let index = 0; index < length; index += 1) {
      const phase = (2 * Math.PI * 220 * index) / sampleRate;
      buffer[index] =
        0.5 * Math.sin(phase) +
        0.25 * Math.sin(phase * 2) +
        0.12 * Math.sin(phase * 3);
    }

    const frequency = detectPitch(buffer, sampleRate);
    expect(Math.abs((frequency ?? 0) - 220)).toBeLessThan(3);
  });

  it('returns null for silence and very quiet input', () => {
    expect(detectPitch(new Float32Array(2048), 44100)).toBeNull();
    expect(detectPitch(makeTone(440, 44100, 2048, 0.001), 44100)).toBeNull();
  });
});

describe('frequency to note mapping', () => {
  it('maps concert A and middle C to the right notes', () => {
    const a4 = frequencyToReading(440);
    expect(a4).toMatchObject({ midi: 69, note: { letter: 'A', octave: 4 } });
    expect(a4?.cents).toBeCloseTo(0, 5);

    const c4 = frequencyToReading(261.6256);
    expect(c4).toMatchObject({ midi: 60, note: { letter: 'C', octave: 4 } });

    const sharp = frequencyToReading(466.1638);
    expect(sharp).toMatchObject({ midi: 70, note: { letter: 'A', accidental: '#', octave: 4 } });
  });

  it('reports cents away from the nearest note', () => {
    const reading = frequencyToReading(445);
    expect(reading?.midi).toBe(69);
    expect(reading?.cents).toBeGreaterThan(15);
    expect(reading?.cents).toBeLessThan(25);
  });

  it('converts MIDI numbers back to written notes', () => {
    expect(noteFromMidi(60)).toEqual({ letter: 'C', octave: 4 });
    expect(noteFromMidi(61)).toEqual({ letter: 'C', accidental: '#', octave: 4 });
    expect(noteFromMidi(70)).toEqual({ letter: 'A', accidental: '#', octave: 4 });
    expect(noteFromMidi(43)).toEqual({ letter: 'G', octave: 2 });
  });
});
