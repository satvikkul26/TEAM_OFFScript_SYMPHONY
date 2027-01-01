import { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { CameraStatus, HandSide, TrackedHand } from '../types/gestures';
import { GestureEngine } from '../services/gestureEngine';

const MEDIAPIPE_WASM_LOCAL = '/mediapipe/wasm';
const MEDIAPIPE_WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export interface HandTrackingOptions {
  mirror?: boolean;
  onHandsFrame?: (hands: TrackedHand[]) => void;
}

export function useHandTracking({ onHandsFrame }: HandTrackingOptions = {}) {
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [trackedHands, setTrackedHands] = useState<TrackedHand[]>([]);
  const [fps, setFps] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const gestureEngineRef = useRef<GestureEngine>(new GestureEngine());
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const activeRef = useRef(false);
  const hadHandsRef = useRef(false);
  const onHandsFrameRef = useRef(onHandsFrame);
  const fpsCounterRef = useRef({ frames: 0, lastReset: performance.now() });

  useEffect(() => {
    onHandsFrameRef.current = onHandsFrame;
  }, [onHandsFrame]);

  const stop = useCallback(() => {
    activeRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    gestureEngineRef.current.resetAll();
    setTrackedHands([]);
    setFps(0);
    setStatus('idle');
    setErrorMessage(null);
  }, []);

  const loadLandmarker = useCallback(async (): Promise<HandLandmarker> => {
    if (landmarkerRef.current) return landmarkerRef.current;

    let vision;
    try {
      vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_LOCAL);
    } catch {
      vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN);
    }

    const createWithDelegate = async (delegate: 'GPU' | 'CPU') =>
      HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: HAND_MODEL_URL,
          delegate,
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.5,
      });

    let landmarker: HandLandmarker;
    try {
      landmarker = await createWithDelegate('GPU');
    } catch {
      landmarker = await createWithDelegate('CPU');
    }

    landmarkerRef.current = landmarker;
    return landmarker;
  }, []);

  const startLoop = useCallback(() => {
    const loop = () => {
      if (!activeRef.current) return;

      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (video && landmarker && video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime;
        const now = performance.now();

        try {
          const result = landmarker.detectForVideo(video, now);
          const nextHands: TrackedHand[] = [];
          const seenSides = new Set<HandSide>();

          if (result.landmarks && result.landmarks.length > 0) {
            result.landmarks.forEach((lmList, idx) => {
              const handednessEntry = result.handednesses?.[idx]?.[0];
              const rawSide = handednessEntry?.categoryName === 'Left' ? 'Left' : 'Right';
              // Prevent duplicate sides if model momentarily classifies both hands the same
              const side: HandSide = seenSides.has(rawSide)
                ? rawSide === 'Left'
                  ? 'Right'
                  : 'Left'
                : rawSide;
              seenSides.add(side);
              const confidence = handednessEntry?.score ?? 0.85;

              const tracked = gestureEngineRef.current.processLandmarks(side, lmList, confidence, now);
              nextHands.push(tracked);
            });
          }

          if (!seenSides.has('Left')) gestureEngineRef.current.resetHand('Left');
          if (!seenSides.has('Right')) gestureEngineRef.current.resetHand('Right');

          // Avoid re-rendering React on every empty camera frame
          if (nextHands.length > 0 || hadHandsRef.current) {
            hadHandsRef.current = nextHands.length > 0;
            setTrackedHands(nextHands);
          }
          onHandsFrameRef.current?.(nextHands);

          fpsCounterRef.current.frames++;
          if (now - fpsCounterRef.current.lastReset >= 1000) {
            setFps(fpsCounterRef.current.frames);
            fpsCounterRef.current.frames = 0;
            fpsCounterRef.current.lastReset = now;
          }
        } catch {
          // Skip transient frame errors cleanly
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  }, []);

  const start = useCallback(async () => {
    if (activeRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error');
      setErrorMessage('Camera API is not supported in this browser.');
      return;
    }

    setStatus('initializing');
    setErrorMessage(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 960 },
          height: { ideal: 540 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;

      // Handle unexpected camera disconnect
      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          stop();
          setStatus('not-found');
          setErrorMessage('Camera was disconnected. Reconnect and restart the session.');
        };
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setStatus('loading-model');
      await loadLandmarker();

      activeRef.current = true;
      setStatus('active');
      startLoop();
    } catch (err) {
      const domErr = err as DOMException;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
        setStatus('permission-denied');
        setErrorMessage('Camera permission was denied. Allow access in your browser settings to use hand gestures.');
      } else if (domErr?.name === 'NotFoundError' || domErr?.name === 'DevicesNotFoundError') {
        setStatus('not-found');
        setErrorMessage('No webcam found. You can still play instruments directly using your keyboard or mouse.');
      } else {
        setStatus('error');
        setErrorMessage(
          err instanceof Error
            ? `Tracking error: ${err.message}`
            : 'Unable to initialize camera and hand tracking.'
        );
      }
    }
  }, [loadLandmarker, startLoop, stop]);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, []);

  return {
    videoRef,
    status,
    errorMessage,
    trackedHands,
    fps,
    gestureEngine: gestureEngineRef.current,
    start,
    stop,
  };
}
