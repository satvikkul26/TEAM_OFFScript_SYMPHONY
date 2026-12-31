import { useCallback, useEffect, useRef, useState } from 'react';
import type { MicStatus } from '../types/gestures';
import { audioEngine } from '../services/audioEngine';

/**
 * Live vocal microphone monitoring via MediaDevices + Web Audio API.
 * Strictly live monitoring only — zero recording or storage.
 */
export function useMicrophone() {
  const [status, setStatus] = useState<MicStatus>('disabled');
  const [level, setLevel] = useState(0); // 0..1 RMS level
  const [gain, setGainState] = useState(0.65);
  const [muted, setMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const ownContextRef = useRef(false);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setLevel(0);
  }, []);

  const disable = useCallback(() => {
    stopMeter();
    try {
      sourceRef.current?.disconnect();
      gainNodeRef.current?.disconnect();
      analyserRef.current?.disconnect();
    } catch {
      // Safe disconnect
    }
    sourceRef.current = null;
    gainNodeRef.current = null;
    analyserRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (ownContextRef.current && ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
      ownContextRef.current = false;
    }

    setStatus('disabled');
    setErrorMessage(null);
  }, [stopMeter]);

  const startMeter = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.fftSize);

    const tick = () => {
      if (!analyserRef.current) return;
      analyserRef.current.getByteTimeDomainData(data);
      let sumSq = 0;
      for (let i = 0; i < data.length; i++) {
        const centered = (data[i] - 128) / 128;
        sumSq += centered * centered;
      }
      const rms = Math.sqrt(sumSq / data.length);
      const scaled = Math.min(1, rms * 3.8);
      setLevel((prev) => (scaled > prev ? scaled : prev * 0.84 + scaled * 0.16));
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const enable = useCallback(async () => {
    if (status === 'active' || status === 'requesting') return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error');
      setErrorMessage('Microphone API is unavailable in this browser.');
      return;
    }

    setStatus('requesting');
    setErrorMessage(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
        video: false,
      });

      streamRef.current = stream;

      // Reuse Tone's AudioContext so mic mixes seamlessly with instruments
      const sharedCtx = audioEngine.getContext();
      let ctx: AudioContext;
      if (sharedCtx) {
        ctx = sharedCtx;
        ownContextRef.current = false;
      } else {
        ctx = new AudioContext();
        ownContextRef.current = true;
      }
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      ctxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 95; // Remove desk rumble

      const gainNode = ctx.createGain();
      gainNode.gain.value = muted ? 0 : gain;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.7;

      source.connect(highpass);
      highpass.connect(gainNode);
      gainNode.connect(analyser);
      gainNode.connect(ctx.destination);

      sourceRef.current = source;
      gainNodeRef.current = gainNode;
      analyserRef.current = analyser;

      setStatus('active');
      startMeter();
    } catch (err) {
      const domErr = err as DOMException;
      if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
        setStatus('permission-denied');
        setErrorMessage('Microphone access was denied. Enable it in browser permissions to sing along.');
      } else if (domErr?.name === 'NotFoundError') {
        setStatus('error');
        setErrorMessage('No microphone detected on this device.');
      } else {
        setStatus('error');
        setErrorMessage('Could not access microphone input.');
      }
    }
  }, [gain, muted, startMeter, status]);

  const setGain = useCallback(
    (value: number) => {
      const clamped = Math.max(0, Math.min(1.5, value));
      setGainState(clamped);
      if (gainNodeRef.current && ctxRef.current && !muted) {
        gainNodeRef.current.gain.setTargetAtTime(clamped, ctxRef.current.currentTime, 0.03);
      }
    },
    [muted]
  );

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      if (gainNodeRef.current && ctxRef.current) {
        gainNodeRef.current.gain.setTargetAtTime(next ? 0 : gain, ctxRef.current.currentTime, 0.03);
      }
      return next;
    });
  }, [gain]);

  useEffect(() => {
    return () => {
      disable();
    };
  }, [disable]);

  return {
    status,
    level,
    gain,
    muted,
    errorMessage,
    enable,
    disable,
    setGain,
    toggleMute,
  };
}
