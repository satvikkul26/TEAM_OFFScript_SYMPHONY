import { useEffect, useRef } from 'react';
import type { TrackedHand } from '../types/gestures';

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // index
  [0, 9], [9, 10], [10, 11], [11, 12],  // middle
  [0, 13], [13, 14], [14, 15], [15, 16],// ring
  [0, 17], [17, 18], [18, 19], [19, 20],// pinky
  [5, 9], [9, 13], [13, 17],            // palm bridge
];

interface GestureVisualizerProps {
  hand: TrackedHand | null;
  mirror?: boolean;
  label?: string;
  compact?: boolean;
}

/**
 * Minimal architectural 21-landmark hand wireframe visualizer on HTML Canvas.
 * Uses strictly warm charcoal/taupe/olive ink matching the studio aesthetic.
 */
export function GestureVisualizer({ hand, mirror = true, label, compact = false }: GestureVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const styles = getComputedStyle(document.documentElement);
    const borderCol = styles.getPropertyValue('--border-subtle').trim() || '#ded7ca';
    const textCol = styles.getPropertyValue('--text').trim() || '#22211f';
    const mutedCol = styles.getPropertyValue('--text-muted').trim() || '#7a7368';
    const oliveCol = styles.getPropertyValue('--active-olive').trim() || '#777969';

    // Subtle calibration crosshair grid
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(width * 0.5, 0);
    ctx.lineTo(width * 0.5, height);
    ctx.moveTo(0, height * 0.5);
    ctx.lineTo(width, height * 0.5);
    ctx.stroke();

    if (!hand) {
      ctx.fillStyle = mutedCol;
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('AWAITING HAND', width / 2, height / 2 + 3);
      return;
    }

    const lm = hand.smoothedLandmarks;
    const toPt = (idx: number) => {
      const p = lm[idx];
      const x = (mirror ? 1 - p.x : p.x) * width;
      const y = p.y * height;
      return { x, y };
    };

    // Draw bone segments
    ctx.strokeStyle = hand.isPinching || hand.isFist ? oliveCol : textCol;
    ctx.lineWidth = compact ? 1.25 : 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [a, b] of HAND_CONNECTIONS) {
      const p1 = toPt(a);
      const p2 = toPt(b);
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
    }
    ctx.stroke();

    // Draw 21 landmark joints
    for (let i = 0; i < lm.length; i++) {
      const pt = toPt(i);
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isTip ? 3 : 1.6, 0, Math.PI * 2);
      ctx.fillStyle = isTip && hand.isPinching ? oliveCol : textCol;
      ctx.fill();
    }

    // Palm focal ring
    const palmX = (mirror ? 1 - hand.palmCenter.x : hand.palmCenter.x) * width;
    const palmY = hand.palmCenter.y * height;
    ctx.beginPath();
    ctx.arc(palmX, palmY, hand.isPinching ? 10 : 7, 0, Math.PI * 2);
    ctx.strokeStyle = hand.isPinching ? oliveCol : mutedCol;
    ctx.lineWidth = 1;
    ctx.stroke();
  }, [hand, mirror, compact]);

  return (
    <div
      className="relative overflow-hidden border"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg)',
        height: compact ? '112px' : '148px',
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" aria-label={label || 'Hand gesture tracking canvas'} />
      {label && (
        <span className="micro-label pointer-events-none absolute left-2 top-2 !text-[9px]">
          {label}
        </span>
      )}
      {hand && (
        <span
          className="micro-label pointer-events-none absolute bottom-1.5 right-2 !text-[9px]"
          style={{ color: hand.isPinching || hand.isFist ? 'var(--active-olive)' : 'var(--text-muted)' }}
        >
          {hand.isPinching ? 'PINCH' : hand.isFist ? 'FIST' : `${hand.extendedCount} EXT`}
        </span>
      )}
    </div>
  );
}
