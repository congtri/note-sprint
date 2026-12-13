import {
  formatNote,
  noteFrequency,
  noteFromMidi,
  noteToMidi,
  type Note,
} from '../domain/notes';
import type { NoteSound } from '../storage/types';
import { PIANO_SAMPLE_DIR, PIANO_SAMPLE_FILES } from './pianoSamples';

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

const activeSamples = new Set<HTMLAudioElement>();

/** Picks one of the recorded piano takes for a note, when available. */
export function getPianoSampleUrl(
  note: Note,
  randomValue: number = Math.random(),
): string | null {
  // The pack spells every key with sharps, so flats resolve to the enharmonic
  // sharp (for example Db4 plays the C#4 take) instead of a wrong neighbour.
  const key = formatNote(noteFromMidi(noteToMidi(note)));
  const files = PIANO_SAMPLE_FILES[key];
  if (!files || files.length === 0) return null;
  const file =
    files[Math.min(files.length - 1, Math.max(0, Math.floor(randomValue * files.length)))];
  if (!file) return null;
  const base = import.meta.env?.BASE_URL ?? '/';
  return `${base}${PIANO_SAMPLE_DIR}${file}`;
}

function playSample(note: Note): boolean {
  if (typeof Audio === 'undefined') return false;
  const url = getPianoSampleUrl(note);
  if (!url) return false;

  try {
    const audio = new Audio(url);
    audio.preload = 'auto';
    audio.volume = 0.8;
    activeSamples.add(audio);
    let fellBack = false;

    const cleanup = () => {
      activeSamples.delete(audio);
    };
    const fallback = () => {
      if (fellBack) return;
      fellBack = true;
      cleanup();
      playSynthNote(note);
    };

    audio.addEventListener('ended', cleanup, { once: true });
    audio.addEventListener('error', fallback, { once: true });
    const played = audio.play();
    if (played && typeof played.catch === 'function') {
      void played.catch(fallback);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Plays the current note when the learner taps it. Uses the bundled recorded
 * piano samples when selected, falling back to the synthesized tone if a
 * sample cannot be loaded (for example offline before its first fetch).
 */
export function playPianoNote(note: Note, sound: NoteSound = 'piano'): void {
  if (sound === 'piano' && playSample(note)) return;
  playSynthNote(note);
}

/** The original synthesized piano-like tone, also used as a fallback. */
export function playSynthNote(note: Note): void {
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
