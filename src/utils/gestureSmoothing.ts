import type { Landmark } from '../types/gestures';

/**
 * Exponential moving average smoother for 21 MediaPipe hand landmarks.
 * Reduces webcam jitter while preserving responsive note attacks.
 */
export class LandmarkSmoother {
  private prev: Landmark[] | null = null;
  private readonly alpha: number;

  constructor(alpha = 0.42) {
    this.alpha = alpha;
  }

  smooth(landmarks: Landmark[]): Landmark[] {
    if (!this.prev || this.prev.length !== landmarks.length) {
      this.prev = landmarks.map((l) => ({ ...l }));
      return this.prev.map((l) => ({ ...l }));
    }

    const result: Landmark[] = new Array(landmarks.length);
    for (let i = 0; i < landmarks.length; i++) {
      const p = this.prev[i];
      const c = landmarks[i];
      // Adaptive alpha: move faster during deliberate big gestures, smooth harder when still
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      const dist = Math.hypot(dx, dy);
      const dynamicAlpha = dist > 0.045 ? Math.min(0.85, this.alpha * 1.9) : dist < 0.008 ? this.alpha * 0.55 : this.alpha;

      const smoothed: Landmark = {
        x: p.x + dynamicAlpha * dx,
        y: p.y + dynamicAlpha * dy,
        z: p.z + dynamicAlpha * (c.z - p.z),
      };
      this.prev[i] = smoothed;
      result[i] = smoothed;
    }
    return result;
  }

  reset() {
    this.prev = null;
  }
}

export function distance2D(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function computePalmCenter(landmarks: Landmark[]): Landmark {
  // Average of wrist (0) and MCP knuckles (5, 9, 13, 17)
  const indices = [0, 5, 9, 13, 17];
  let x = 0;
  let y = 0;
  let z = 0;
  for (const idx of indices) {
    x += landmarks[idx].x;
    y += landmarks[idx].y;
    z += landmarks[idx].z;
  }
  const n = indices.length;
  return { x: x / n, y: y / n, z: z / n };
}

/**
 * Normalizes pinch distance relative to hand size (wrist to middle MCP)
 * so detection works at different distances from the webcam.
 */
export function normalizedDistance(a: Landmark, b: Landmark, handScale: number): number {
  const safeScale = Math.max(0.06, handScale);
  return distance2D(a, b) / safeScale;
}

/**
 * Simple cooldown tracker to prevent accidental repeated note triggers on noisy frames.
 */
export class TriggerCooldown {
  private lastFired = new Map<string, number>();

  canFire(key: string, cooldownMs: number, now = performance.now()): boolean {
    const last = this.lastFired.get(key) ?? 0;
    if (now - last >= cooldownMs) {
      this.lastFired.set(key, now);
      return true;
    }
    return false;
  }

  reset(key?: string) {
    if (key) {
      this.lastFired.delete(key);
    } else {
      this.lastFired.clear();
    }
  }

  resetPrefix(prefix: string) {
    for (const k of this.lastFired.keys()) {
      if (k.startsWith(prefix)) {
        this.lastFired.delete(k);
      }
    }
  }
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function mapRange(val: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
  const t = clamp((val - inMin) / (inMax - inMin), 0, 1);
  return outMin + t * (outMax - outMin);
}
