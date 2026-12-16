import type { Side } from '@/types';
import { idx, POSE_CONNECTIONS } from '@/engine/pose/landmarks';

export interface DrawLm { x: number; y: number; visibility: number }
export interface DrawOptions { side: Side; minVisibility?: number; blurFace?: boolean; hideFace?: boolean; scale?: number }

/** Unpacks a compact pose-track frame (33 × [x, y, visibility]). */
export const unpack = (f: number[] | null): DrawLm[] | null => (f ? Array.from({ length: 33 }, (_, i) => ({ x: f[i * 3], y: f[i * 3 + 1], visibility: f[i * 3 + 2] })) : null);

const LEG = (side: Side) => new Set([idx(side, 'hip'), idx(side, 'knee'), idx(side, 'ankle'), idx(side, 'heel'), idx(side, 'toe')]);

/**
 * Draws the skeleton overlay. Landmarks below the visibility threshold are NOT
 * drawn: the overlay never shows a point the model did not actually see.
 */
export function drawPose(ctx: CanvasRenderingContext2D, lms: DrawLm[] | null, x0: number, y0: number, w: number, h: number, o: DrawOptions) {
  if (!lms) return;
  const minV = o.minVisibility ?? 0.5, k = o.scale ?? Math.max(1, Math.min(w, h) / 480);
  const leg = LEG(o.side);
  const P = (i: number) => ({ x: x0 + lms[i].x * w, y: y0 + lms[i].y * h });
  if (o.blurFace || o.hideFace) coverFace(ctx, lms, x0, y0, w, h, !!o.hideFace);
  ctx.lineCap = 'round';
  for (const [a, b] of POSE_CONNECTIONS) {
    if (lms[a].visibility < minV || lms[b].visibility < minV) continue;
    const hi = leg.has(a) && leg.has(b);
    const pa = P(a), pb = P(b);
    ctx.strokeStyle = 'rgba(6,18,36,0.85)'; ctx.lineWidth = (hi ? 7 : 5) * k;
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    ctx.strokeStyle = hi ? '#2dd4bf' : 'rgba(255,255,255,0.9)'; ctx.lineWidth = (hi ? 4 : 2.5) * k;
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
  }
  for (let i = 11; i < 33; i++) {
    if (i >= 17 && i <= 22) continue;
    if (lms[i].visibility < minV) continue;
    const p = P(i), hi = leg.has(i);
    ctx.beginPath(); ctx.arc(p.x, p.y, (hi ? 6 : 4) * k, 0, Math.PI * 2);
    ctx.fillStyle = hi ? '#ffffff' : '#cbd5e1'; ctx.fill();
    ctx.lineWidth = 2 * k; ctx.strokeStyle = hi ? '#0f766e' : '#0b1e3a'; ctx.stroke();
  }
}

/** Blurs (or blacks out) the head region derived from face landmarks 0–10. */
export function coverFace(ctx: CanvasRenderingContext2D, lms: DrawLm[], x0: number, y0: number, w: number, h: number, solid: boolean) {
  const pts = lms.slice(0, 11).filter((l) => l.visibility > 0.2);
  if (pts.length < 2) return;
  const sh = Math.hypot((lms[11].x - lms[12].x) * w, (lms[11].y - lms[12].y) * h);
  let cx = 0, cy = 0;
  for (const p of pts) { cx += p.x; cy += p.y; }
  cx = x0 + (cx / pts.length) * w; cy = y0 + (cy / pts.length) * h;
  let r = 0;
  for (const p of pts) r = Math.max(r, Math.hypot(x0 + p.x * w - cx, y0 + p.y * h - cy));
  r = Math.max(r * 1.9, sh * 0.45, Math.min(w, h) * 0.05);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  if (solid) { ctx.fillStyle = '#0b1e3a'; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
  else {
    // Pixelation: robust across browsers (ctx.filter blur is not supported on all).
    const n = 10, s = Math.max(2, Math.ceil((2 * r) / n));
    const sx = Math.max(0, Math.floor(cx - r)), sy = Math.max(0, Math.floor(cy - r));
    try {
      const img = ctx.getImageData(sx, sy, Math.ceil(2 * r), Math.ceil(2 * r));
      for (let y = 0; y < img.height; y += s) for (let x = 0; x < img.width; x += s) {
        const i = (Math.min(img.height - 1, y + (s >> 1)) * img.width + Math.min(img.width - 1, x + (s >> 1))) * 4;
        ctx.fillStyle = `rgb(${img.data[i]},${img.data[i + 1]},${img.data[i + 2]})`;
        ctx.fillRect(sx + x, sy + y, s, s);
      }
    } catch { ctx.fillStyle = '#0b1e3a'; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
  }
  ctx.restore();
}
