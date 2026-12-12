import { noteFrequency, type Note } from '../domain/notes';

let audioContext: AudioContext | null = null;

type AudioContextConstructor = typeof AudioContext;
function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null;
  const candidate =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  return candidate ?? null;
}

/**
 * Short, quiet tone used as optional answer feedback. Disabled by default.
 * Failures are swallowed: sound must never break practice.
 */
export function playFeedbackSound(correct: boolean, enabled: boolean): void {
  if (!enabled) return;
  const Constructor = getAudioContextConstructor();
  if (!Constructor) return;

  try {
    audioContext ??= new Constructor();
    const context = audioContext;
    if (context.state === 'suspended') {
      void context.resume();
    }

    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(correct ? 880 : 240, now);
    if (correct) {
      oscillator.frequency.setValueAtTime(1320, now + 0.07);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (correct ? 0.18 : 0.22));

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.24);
  } catch {
    // Ignore audio failures (autoplay policy, missing device, etc.).
  }
}

/**
 * Plays a piano-like tone for the given note. Used when the learner taps the
 * rendered note, independent of the optional answer-feedback beep.
 */
export function playPianoNote(note: Note): void {
  const Constructor = getAudioContextConstructor();
  if (!Constructor) return;

  try {
    audioContext ??= new Constructor();
    const context = audioContext;
    if (context.state === 'suspended') {
      void context.resume();
    }

    const now = context.currentTime;
    const frequency = noteFrequency(note);
    const duration = 1.35;

    const master = context.createGain();
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.6;
    filter.frequency.setValueAtTime(Math.min(9000, frequency * 10), now);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(700, frequency * 3),
      now + duration,
    );

    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.22, now + 0.012);
    master.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    master.connect(filter);
    filter.connect(context.destination);

    // Additive partials with slightly different decays give a soft,
    // piano-like attack without shipping large sample files.
    const partials = [
      { ratio: 1, gain: 0.7, decay: 1 },
      { ratio: 2.001, gain: 0.28, decay: 0.7 },
      { ratio: 3.003, gain: 0.12, decay: 0.5 },
      { ratio: 4.01, gain: 0.05, decay: 0.35 },
    ] as const;

    for (const partial of partials) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const partialEnd = now + duration * partial.decay;

      oscillator.type = partial.ratio === 1 ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency * partial.ratio, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(partial.gain, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, partialEnd);

      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(now);
      oscillator.stop(partialEnd + 0.05);
    }
  } catch {
    // Ignore audio failures (autoplay policy, missing device, etc.).
  }
}
