import { afterEach, describe, expect, it, vi } from 'vitest';
import { PIANO_SAMPLE_FILES } from '../src/ui/pianoSamples';
import { getPianoSampleUrl, playPianoNote } from '../src/ui/sound';

class FakeParam {
  setValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
}

class FakeNode {
  connect = vi.fn();
}

class FakeGain extends FakeNode {
  gain = new FakeParam();
}

class FakeOscillator extends FakeNode {
  type = 'sine';
  frequency = new FakeParam();
  detune = new FakeParam();
  start = vi.fn();
  stop = vi.fn();
}

class FakeFilter extends FakeNode {
  type = 'lowpass';
  frequency = new FakeParam();
  Q = { value: 0 };
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  static oscillators: FakeOscillator[] = [];

  state = 'running';
  currentTime = 0;
  destination = {};
  resume = vi.fn();

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  createGain() {
    return new FakeGain();
  }

  createOscillator() {
    const oscillator = new FakeOscillator();
    FakeAudioContext.oscillators.push(oscillator);
    return oscillator;
  }

  createBiquadFilter() {
    return new FakeFilter();
  }
}

afterEach(() => {
  delete (window as { AudioContext?: unknown }).AudioContext;
  FakeAudioContext.instances = [];
  FakeAudioContext.oscillators = [];
});

describe('piano samples', () => {
  it('maps the full 88-key range to recorded takes', () => {
    expect(Object.keys(PIANO_SAMPLE_FILES)).toHaveLength(88);
    for (const files of Object.values(PIANO_SAMPLE_FILES)) {
      expect(files).toHaveLength(1);
    }
  });

  it('maps every natural note in the app range to its recorded take', () => {
    for (let octave = 2; octave <= 6; octave += 1) {
      for (const letter of ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const) {
        const url = getPianoSampleUrl({ letter, octave }, 0);
        expect(url).toContain('audio/piano-keys-long-reverb/');
        expect(url).toMatch(new RegExp(`${letter.toLowerCase()}${octave}\\.ogg$`));
      }
    }
  });

  it('returns null for notes outside the 88-key pack', () => {
    expect(getPianoSampleUrl({ letter: 'C', octave: 9 })).toBeNull();
  });

  it('uses the sharp-spelled take for accidentals', () => {
    expect(getPianoSampleUrl({ letter: 'C', octave: 4, accidental: '#' }, 0)).toContain(
      '448539__tedagame__c4.ogg',
    );
    expect(getPianoSampleUrl({ letter: 'D', octave: 4, accidental: 'b' }, 0)).toContain(
      '448539__tedagame__c4.ogg',
    );
    expect(getPianoSampleUrl({ letter: 'A', octave: 0, accidental: '#' }, 0)).toContain(
      '448573__tedagame__a0.ogg',
    );
  });

  it('never plays the natural take for an accidental', () => {
    for (let octave = 1; octave <= 7; octave += 1) {
      for (const letter of ['C', 'D', 'F', 'G', 'A'] as const) {
        const natural = getPianoSampleUrl({ letter, octave }, 0);
        const sharp = getPianoSampleUrl({ letter, octave, accidental: '#' }, 0);
        expect(sharp).not.toBeNull();
        expect(sharp).not.toBe(natural);
      }
    }
  });
});

describe('piano playback', () => {
  it('creates an oscillator stack tuned to the note', () => {
    (window as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;

    playPianoNote({ letter: 'A', octave: 4 }, 'synth');

    expect(FakeAudioContext.instances).toHaveLength(1);
    expect(FakeAudioContext.oscillators).toHaveLength(4);
    expect(FakeAudioContext.oscillators[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(
      440,
      0,
    );
    const secondPartial = FakeAudioContext.oscillators[1]?.frequency.setValueAtTime.mock
      .calls[0]?.[0] as number;
    expect(secondPartial).toBeCloseTo(880.44, 1);
    for (const oscillator of FakeAudioContext.oscillators) {
      expect(oscillator.start).toHaveBeenCalled();
      expect(oscillator.stop).toHaveBeenCalled();
    }
  });

  it('does nothing when Web Audio is unavailable', () => {
    expect(() => playPianoNote({ letter: 'C', octave: 4 }, 'synth')).not.toThrow();
  });
});
