import { useEffect, useRef, useState, type RefObject } from 'react';
import { Camera, CameraOff, AlertCircle, Eye, EyeOff, FlipHorizontal, Check } from 'lucide-react';
import type { CameraStatus, TrackedHand } from '../types/gestures';
import type { ChordSpec } from '../services/chordEngine';
import { CHORD_ZONE_BOUNDS, getChordZoneIndex } from '../services/gestureEngine';

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

export interface ChordFlash {
  symbol: string;
  seq: number;
}

interface CameraPreviewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  errorMessage: string | null;
  hands: TrackedHand[];
  fps: number;
  showSkeleton: boolean;
  mirrorCamera: boolean;
  onToggleSkeleton: () => void;
  onToggleMirror: () => void;
  onStartSession: () => void;
  slot1Label: string;
  slot2Label: string;
  slot1Hand: 'left' | 'right' | 'either';
  slot2Hand: 'left' | 'right' | 'either';
  slot1Chords: ChordSpec[];
  slot2Chords: ChordSpec[];
  chordFlash: ChordFlash | null;
  tutorialActive: boolean;
  onDismissTutorial: () => void;
}

const TUTORIAL_STEPS = [
  { id: 0, title: 'Raise your hand', hint: 'Hold one palm in front of the camera' },
  { id: 1, title: 'Move to chord 2', hint: 'Slide horizontally into the 2nd box' },
  { id: 2, title: 'Pinch to play', hint: 'Touch thumb and index finger together' },
] as const;

export function CameraPreview({
  videoRef,
  status,
  errorMessage,
  hands,
  fps,
  showSkeleton,
  mirrorCamera,
  onToggleSkeleton,
  onToggleMirror,
  onStartSession,
  slot1Label,
  slot2Label,
  slot1Hand,
  slot2Hand,
  slot1Chords,
  slot2Chords,
  chordFlash,
  tutorialActive,
  onDismissTutorial,
}: CameraPreviewProps) {
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [visibleFlash, setVisibleFlash] = useState<ChordFlash | null>(null);

  // Brief large chord flash on video when any chord fires
  useEffect(() => {
    if (!chordFlash) return;
    setVisibleFlash(chordFlash);
    const id = window.setTimeout(() => {
      setVisibleFlash((curr) => (curr?.seq === chordFlash.seq ? null : curr));
    }, 640);
    return () => window.clearTimeout(id);
  }, [chordFlash]);

  // Reset tutorial step when replayed
  useEffect(() => {
    if (tutorialActive) {
      setTutorialStep(0);
    }
  }, [tutorialActive]);

  // Auto-advance first-time tutorial on real gesture actions
  useEffect(() => {
    if (!tutorialActive) return;

    if (tutorialStep === 0 && hands.length > 0) {
      setTutorialStep(1);
    } else if (tutorialStep === 1 && hands.length > 0) {
      const hitChord2 = hands.some((hand) => {
        const hx = mirrorCamera ? 1 - hand.palmCenter.x : hand.palmCenter.x;
        return getChordZoneIndex(hx, 4) === 1;
      });
      if (hitChord2) setTutorialStep(2);
    } else if (tutorialStep === 2 && hands.some((h) => h.isPinching)) {
      setTutorialStep(3);
    }
  }, [hands, mirrorCamera, tutorialActive, tutorialStep]);

  // Close tutorial cleanly after reaching step 3 (separate effect so step change won't cancel its own timer)
  useEffect(() => {
    if (!tutorialActive || tutorialStep !== 3) return;
    const id = window.setTimeout(onDismissTutorial, 900);
    return () => window.clearTimeout(id);
  }, [onDismissTutorial, tutorialActive, tutorialStep]);

  // Auto-dismiss tutorial gently after 20 seconds so it never lingers
  useEffect(() => {
    if (!tutorialActive || status !== 'active') return;
    const id = window.setTimeout(onDismissTutorial, 20000);
    return () => window.clearTimeout(id);
  }, [onDismissTutorial, status, tutorialActive]);

  useEffect(() => {
    const canvas = overlayRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (status !== 'active') return;

    const ivory = '#F5F1E8';
    const olive = '#B5BA9C';
    const stone = 'rgba(245, 241, 232, 0.72)';

    const leftChords = slot1Hand === 'left' ? slot1Chords : slot2Chords;
    const rightChords = slot1Hand === 'right' ? slot1Chords : slot2Chords;

    const activeLeftZones = new Set<number>();
    const activeRightZones = new Set<number>();
    const activePinchLeft = new Set<number>();
    const activePinchRight = new Set<number>();

    for (const hand of hands) {
      const hx = mirrorCamera ? 1 - hand.palmCenter.x : hand.palmCenter.x;
      if (hx < 0.5) {
        const zIdx = getChordZoneIndex(hx, leftChords.length);
        activeLeftZones.add(zIdx);
        if (hand.isPinching) activePinchLeft.add(zIdx);
      } else {
        const zIdx = getChordZoneIndex(hx, rightChords.length);
        activeRightZones.add(zIdx);
        if (hand.isPinching) activePinchRight.add(zIdx);
      }
    }

    const drawHalfZones = (
      start: number,
      end: number,
      chords: ChordSpec[],
      activeSet: Set<number>,
      pinchSet: Set<number>
    ) => {
      const total = chords.length;
      const boxW = ((end - start) * width) / total;
      const stripY = height - 38;
      const stripH = 28;

      for (let i = 0; i < total; i++) {
        const x = start * width + i * boxW;
        const isActive = activeSet.has(i);
        const isPinching = pinchSet.has(i);
        const highlightTutorial = tutorialActive && tutorialStep === 1 && i === 1;

        if (i > 0) {
          ctx.strokeStyle = 'rgba(245, 241, 232, 0.14)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(x, 34);
          ctx.lineTo(x, stripY - 4);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = isPinching
          ? 'rgba(119, 121, 105, 0.88)'
          : highlightTutorial
            ? 'rgba(181, 186, 156, 0.35)'
            : isActive
              ? 'rgba(245, 241, 232, 0.24)'
              : 'rgba(34, 33, 31, 0.56)';
        ctx.fillRect(x + 1, stripY, boxW - 2, stripH);

        ctx.strokeStyle = isPinching || highlightTutorial
          ? olive
          : isActive
            ? 'rgba(245, 241, 232, 0.85)'
            : 'rgba(245, 241, 232, 0.24)';
        ctx.lineWidth = isActive || highlightTutorial ? 1.4 : 0.8;
        ctx.strokeRect(x + 1, stripY, boxW - 2, stripH);

        const chord = chords[i];
        ctx.textAlign = 'center';
        ctx.fillStyle = isActive || highlightTutorial ? ivory : 'rgba(245, 241, 232, 0.8)';
        ctx.font = '500 11px "IBM Plex Mono", monospace';
        ctx.fillText(chord?.symbol ?? String(i + 1), x + boxW / 2, stripY + 18);
      }
      ctx.textAlign = 'left';
    };

    if (leftChords.length > 0) {
      drawHalfZones(CHORD_ZONE_BOUNDS.left.start, CHORD_ZONE_BOUNDS.left.end, leftChords, activeLeftZones, activePinchLeft);
    }
    if (rightChords.length > 0) {
      drawHalfZones(CHORD_ZONE_BOUNDS.right.start, CHORD_ZONE_BOUNDS.right.end, rightChords, activeRightZones, activePinchRight);
    }

    if (!showSkeleton || hands.length === 0) return;

    for (const hand of hands) {
      const lm = hand.smoothedLandmarks;
      const toPt = (idx: number) => ({
        x: (mirrorCamera ? 1 - lm[idx].x : lm[idx].x) * width,
        y: lm[idx].y * height,
      });

      const isActiveGesture = hand.isPinching || hand.isFist;
      ctx.strokeStyle = isActiveGesture ? olive : stone;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [a, b] of HAND_CONNECTIONS) {
        const p1 = toPt(a);
        const p2 = toPt(b);
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();

      for (let i = 0; i < lm.length; i++) {
        const pt = toPt(i);
        const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isTip ? 3.2 : 1.75, 0, Math.PI * 2);
        ctx.fillStyle = isTip && isActiveGesture ? olive : ivory;
        ctx.fill();
      }

      const wrist = toPt(0);
      const assigned =
        (hand.side === 'Left' && slot1Hand === 'left') || (hand.side === 'Right' && slot1Hand === 'right')
          ? slot1Label
          : (hand.side === 'Left' && slot2Hand === 'left') || (hand.side === 'Right' && slot2Hand === 'right')
            ? slot2Label
            : '';

      const tag = `${hand.side.toUpperCase()}${assigned ? ` · ${assigned.toUpperCase()}` : ''}`;
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      const tw = ctx.measureText(tag).width;
      const lx = Math.max(8, Math.min(width - tw - 16, wrist.x - tw / 2));
      const ly = Math.max(20, Math.min(height - 46, wrist.y + 18));

      ctx.fillStyle = 'rgba(34, 33, 31, 0.78)';
      ctx.fillRect(lx - 5, ly - 10, tw + 10, 15);
      ctx.fillStyle = isActiveGesture ? olive : ivory;
      ctx.fillText(tag, lx, ly + 1);
    }
  }, [hands, mirrorCamera, showSkeleton, slot1Chords, slot1Hand, slot1Label, slot2Chords, slot2Hand, slot2Label, status, tutorialActive, tutorialStep]);

  const isStreaming = status === 'active' || status === 'loading-model';

  return (
    <div
      className="relative mx-auto aspect-video h-full w-auto max-w-full overflow-hidden border"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: '#1f1e1c',
        maxHeight: 'clamp(250px, 50vh, 430px)',
      }}
    >
      <video
        ref={videoRef}
        playsInline
        muted
        className="h-full w-full object-cover transition-opacity duration-300"
        style={{
          transform: mirrorCamera ? 'scaleX(-1)' : 'none',
          opacity: isStreaming ? 0.92 : 0,
          filter: 'saturate(0.72) contrast(0.96)',
        }}
      />

      <canvas
        ref={overlayRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      {status === 'active' && (
        <div
          className="pointer-events-none absolute bottom-0 top-0 left-1/2 w-[1px]"
          style={{ backgroundColor: 'rgba(245, 241, 232, 0.16)' }}
        />
      )}

      {/* Large Brief Chord Flash Overlay (respects prefers-reduced-motion) */}
      {visibleFlash && (
        <div
          key={visibleFlash.seq}
          className="chord-flash pointer-events-none absolute left-1/2 top-1/2 select-none font-display text-[3.8rem] leading-none text-[#F5F1E8] sm:text-[5rem]"
          style={{ textShadow: '0 2px 18px rgba(34, 33, 31, 0.72)' }}
          aria-live="polite"
        >
          {visibleFlash.symbol}
        </div>
      )}

      {/* Top Status Bar */}
      <div className="pointer-events-none absolute left-2.5 right-2.5 top-2 flex items-center justify-between">
        <div className="flex items-center gap-2 bg-[#22211f]/80 px-2 py-0.5 text-[#f5f1e8]">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor:
                status === 'active'
                  ? '#9aa084'
                  : status === 'loading-model' || status === 'initializing'
                    ? '#c8b288'
                    : '#7a7368',
            }}
          />
          <span className="font-mono text-[10px] uppercase tracking-widest">
            {status === 'active'
              ? `Tracking · ${hands.length}/2 hands`
              : status === 'loading-model'
                ? 'Loading model…'
                : status === 'initializing'
                  ? 'Requesting camera…'
                  : 'Camera standby'}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1">
          {status === 'active' && fps > 0 && (
            <span className="bg-[#22211f]/80 px-1.5 py-0.5 font-mono text-[10px] text-[#c8c0b4]">
              {fps} FPS
            </span>
          )}
          <button
            type="button"
            onClick={onToggleSkeleton}
            className="flex h-6 w-6 items-center justify-center bg-[#22211f]/80 text-[#f5f1e8] transition-opacity hover:opacity-80"
            title={showSkeleton ? 'Hide hand skeleton' : 'Show hand skeleton'}
            aria-label="Toggle hand skeleton overlay"
          >
            {showSkeleton ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={onToggleMirror}
            className="flex h-6 w-6 items-center justify-center bg-[#22211f]/80 text-[#f5f1e8] transition-opacity hover:opacity-80"
            title={mirrorCamera ? 'Disable mirror view' : 'Enable mirror view'}
            aria-label="Toggle camera mirror"
          >
            <FlipHorizontal className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Skippable First-Time Tutorial Overlay (auto-advances on gesture) */}
      {tutorialActive && (
        <div
          className="absolute bottom-12 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 border border-[#F5F1E8]/25 bg-[#22211f]/88 px-3 py-2 text-[#F5F1E8]"
          role="region"
          aria-label="Quick gesture tutorial"
        >
          <div className="flex items-center gap-3">
            {tutorialStep >= 3 ? (
              <span className="flex items-center gap-1.5 text-[0.75rem] font-medium text-[#B5BA9C]">
                <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                You’re ready to play!
              </span>
            ) : (
              <>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#B5BA9C]">
                  Step {tutorialStep + 1}/3
                </span>
                <div>
                  <p className="text-[0.8125rem] font-medium leading-tight">
                    {TUTORIAL_STEPS[tutorialStep].title}
                  </p>
                  <p className="text-[11px] text-[#c8c0b4]">
                    {TUTORIAL_STEPS[tutorialStep].hint}
                  </p>
                </div>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onDismissTutorial}
            className="border border-[#F5F1E8]/35 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#F5F1E8] transition-colors hover:bg-[#F5F1E8]/10"
          >
            Skip
          </button>
        </div>
      )}

      {/* Empty / Permission / Error States */}
      {!isStreaming && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-[#f5f1e8]">
          {status === 'permission-denied' || status === 'error' ? (
            <>
              <AlertCircle className="mb-2 h-5 w-5 text-[#c67d6f]" strokeWidth={1.5} />
              <p className="text-[0.875rem] font-medium">
                {status === 'permission-denied' ? 'Camera access denied' : 'Camera unavailable'}
              </p>
              <p className="mt-1 max-w-sm text-[0.75rem] leading-relaxed text-[#b8b0a4]">
                {errorMessage || 'Allow webcam access for gestures, or play with keys 1–4 and Shift+1–4.'}
              </p>
              <button
                type="button"
                onClick={onStartSession}
                className="mt-3 border border-[#f5f1e8]/40 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[#f5f1e8] hover:bg-[#f5f1e8]/10"
              >
                Retry camera
              </button>
            </>
          ) : status === 'not-found' ? (
            <>
              <CameraOff className="mb-2 h-5 w-5 text-[#b8b0a4]" strokeWidth={1.5} />
              <p className="text-[0.875rem] font-medium">No webcam detected</p>
              <p className="mt-1 max-w-sm text-[0.75rem] leading-relaxed text-[#b8b0a4]">
                Use keys 1–4 (Instrument 01), Shift+1–4 (Instrument 02), or click any chord directly.
              </p>
            </>
          ) : (
            <>
              <Camera className="mb-2 h-5 w-5 text-[#b8b0a4]" strokeWidth={1.5} />
              <p className="font-display text-[1.1rem] text-[#f5f1e8]">
                {status === 'initializing' ? 'Connecting camera…' : 'Ready for gestures'}
              </p>
              <p className="mt-1 max-w-xs text-[0.75rem] leading-snug text-[#b8b0a4]">
                Start camera for hand tracking — or play right away with keys 1–4 &amp; Space.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
