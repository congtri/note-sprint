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
