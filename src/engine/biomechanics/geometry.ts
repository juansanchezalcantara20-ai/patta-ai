import type { Pt } from '@/engine/pose/landmarks';

export const RAD2DEG = 180 / Math.PI;
const EPS = 1e-9;

export const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
export const norm = (v: Pt): number => Math.hypot(v.x, v.y);
export const dist = (a: Pt, b: Pt): number => norm(sub(a, b));
export const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * Unsigned angle between two vectors (0..180°), via atan2(|cross|, dot):
 * numerically stable near 0° and 180°, unlike acos(dot).
 * Returns null for degenerate (zero-length) vectors — never a made-up value.
 */
export function angleBetween(u: Pt, v: Pt): number | null {
  if (norm(u) < EPS || norm(v) < EPS) return null;
  const cross = u.x * v.y - u.y * v.x;
  const dot = u.x * v.x + u.y * v.y;
  return Math.atan2(Math.abs(cross), dot) * RAD2DEG;
}

/** Signed angle from u to v (−180..180°). Positive = clockwise on screen (y grows downwards). */
export function signedAngle(u: Pt, v: Pt): number | null {
  if (norm(u) < EPS || norm(v) < EPS) return null;
  return Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y) * RAD2DEG;
}

/** Geometric angle at vertex b formed by points a–b–c (0..180°). */
export const angle3 = (a: Pt, b: Pt, c: Pt): number | null => angleBetween(sub(a, b), sub(c, b));

/** Unsigned inclination of segment from→to with respect to the image vertical (0 = upright). */
export function inclinationFromVertical(from: Pt, to: Pt): number | null {
  return angleBetween(sub(to, from), { x: 0, y: -1 });
}
