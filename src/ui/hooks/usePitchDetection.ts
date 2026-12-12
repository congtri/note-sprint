import { useCallback, useEffect, useRef, useState } from 'react';
import {
  detectPitch,
  frequencyToReading,
  type PitchReading,
} from '../pitchDetection';

export type PitchDetectionStatus =
  | 'idle'
  | 'requesting'
  | 'listening'
  | 'unsupported'
  | 'denied'
  | 'error';

type AudioContextConstructor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextConstructor })
      .webkitAudioContext ??
    null
  );
}

export interface PitchDetectionController {
  status: PitchDetectionStatus;
  reading: PitchReading | null;
  start: () => Promise<void>;
  stop: () => void;
}

/**
 * Microphone-based pitch detection for the Pitch check tool. The stream is
 * owned by this hook and released on stop/unmount; permission failures are
 * surfaced as status instead of throwing.
 */
export function usePitchDetection(): PitchDetectionController {
  const [status, setStatus] = useState<PitchDetectionStatus>('idle');
  const [reading, setReading] = useState<PitchReading | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const activeRef = useRef(false);
  const requestIdRef = useRef(0);

  const release = useCallback(() => {
    activeRef.current = false;
    requestIdRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (contextRef.current) {
      void contextRef.current.close().catch(() => undefined);
      contextRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    release();
    setReading(null);
    setStatus('idle');
  }, [release]);

  const start = useCallback(async () => {
    release();
    const requestId = requestIdRef.current;
    const media = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    if (!media || typeof media.getUserMedia !== 'function') {
      setStatus('unsupported');
      return;
    }

    setStatus('requesting');
    setReading(null);

    let stream: MediaStream;
    try {
      stream = await media.getUserMedia({
        audio: {
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false,
        },
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      const name = error instanceof DOMException ? error.name : '';
      setStatus(
        name === 'NotAllowedError' || name === 'PermissionDeniedError'
          ? 'denied'
          : 'error',
      );
      return;
    }

    if (requestId !== requestIdRef.current) {
      for (const track of stream.getTracks()) track.stop();
      return;
    }

    const Constructor = getAudioContextConstructor();
    if (!Constructor) {
      for (const track of stream.getTracks()) track.stop();
      setStatus('unsupported');
      return;
    }

    streamRef.current = stream;
    try {
      const context = new Constructor();
      await context.resume();
      if (requestId !== requestIdRef.current) {
        void context.close().catch(() => undefined);
        return;
      }
      contextRef.current = context;

      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      let lastUpdate = 0;
      activeRef.current = true;

      const tick = (time: number) => {
        if (!activeRef.current) return;
        rafRef.current = requestAnimationFrame(tick);
        if (time - lastUpdate < 50) return;
        lastUpdate = time;
        analyser.getFloatTimeDomainData(buffer);
        const frequency = detectPitch(buffer, context.sampleRate);
        setReading(frequency === null ? null : frequencyToReading(frequency));
      };

      rafRef.current = requestAnimationFrame(tick);
      setStatus('listening');
    } catch {
      release();
      setStatus('error');
    }
  }, [release]);

  useEffect(() => {
    return () => release();
  }, [release]);

  return { status, reading, start, stop };
}
