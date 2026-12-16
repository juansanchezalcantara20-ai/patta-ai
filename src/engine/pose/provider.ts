import type { ModelVersion, PoseLandmark } from '@/types';

/**
 * Pose-estimation abstraction. The rest of the app only depends on this
 * interface, so MediaPipe can be replaced (MoveNet, YOLO-Pose via ONNX Runtime
 * Web, …) without touching biomechanics, feedback or UI. See docs/ARCHITECTURE.md.
 */
export interface PoseProvider {
  readonly info: ModelVersion;
  /** Returns the tracked subject's 33 landmarks, or null when nobody is detected. */
  detect(source: TexImageSource, timestampMs: number): PoseLandmark[] | null;
  /** Number of people seen in the last frame (for multi-person warnings). */
  readonly lastPersonCount: number;
  close(): void;
}

/**
 * Consistent subject selection across frames when several people are visible:
 * first frame → largest person; afterwards → the pose closest to the previous
 * subject's hip centre (prevents jumping to a bystander).
 */
export function selectSubject(poses: PoseLandmark[][], prev: { x: number; y: number } | null): { pose: PoseLandmark[]; centre: { x: number; y: number } } | null {
  if (!poses.length) return null;
  const centre = (p: PoseLandmark[]) => ({ x: (p[23].x + p[24].x) / 2, y: (p[23].y + p[24].y) / 2 });
  const size = (p: PoseLandmark[]) => {
    let minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (const l of p) { minX = Math.min(minX, l.x); maxX = Math.max(maxX, l.x); minY = Math.min(minY, l.y); maxY = Math.max(maxY, l.y); }
    return (maxX - minX) * (maxY - minY);
  };
  let best = poses[0];
  if (prev) {
    let bd = Infinity;
    for (const p of poses) { const c = centre(p); const d = Math.hypot(c.x - prev.x, c.y - prev.y); if (d < bd) { bd = d; best = p; } }
  } else {
    let bs = -1;
    for (const p of poses) { const s = size(p); if (s > bs) { bs = s; best = p; } }
  }
  return { pose: best, centre: centre(best) };
}
