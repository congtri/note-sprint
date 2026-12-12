import { afterEach, describe, expect, it, vi } from 'vitest';
import { playPianoNote } from '../src/ui/sound';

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

describe('piano playback', () => {
  it('creates an oscillator stack tuned to the note', () => {
    (window as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;

    playPianoNote({ letter: 'A', octave: 4 });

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
    expect(() => playPianoNote({ letter: 'C', octave: 4 })).not.toThrow();
  });
});
