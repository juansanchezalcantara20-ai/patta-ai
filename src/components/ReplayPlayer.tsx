import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, SkipBack } from 'lucide-react';
import type { Session } from '@/types';
import { drawPose, unpack } from '@/utils/drawPose';
import { usePrefs } from '@/i18n';
import { Badge, Button, cx } from './ui';

/** Index of the last track frame at or before time t (binary search). */
export function frameAt(ts: number[], t: number): number {
  let lo = 0, hi = ts.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (ts[m] <= t) lo = m; else hi = m - 1; }
  return lo;
}

/**
 * Interactive player synchronised with the metrics: plays the stored video (if
 * the user chose to keep it) or the pose track alone, and reports its time so
 * charts can show a cursor. Supports play/pause, scrubbing, frame stepping and
 * jumping to a repetition.
 */
export function ReplayPlayer({ session, video, time, onTime, compact = false }: { session: Session; video: Blob | null; time: number; onTime: (t: number) => void; compact?: boolean }) {
  const { t } = usePrefs();
  const canvas = useRef<HTMLCanvasElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const track = session.poseTrack;
  const dur = track && track.t.length ? track.t[track.t.length - 1] : 0;
  const timeRef = useRef(time);
  timeRef.current = time;

  useEffect(() => {
    if (!video) { setUrl(null); return; }
    const u = URL.createObjectURL(video);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [video]);

  const paint = useCallback((tt: number) => {
    const cv = canvas.current;
    if (!cv || !track) return;
    const ctx = cv.getContext('2d')!;
    const W = track.width || 720, H = track.height || 1280;
    if (cv.width !== W) { cv.width = W; cv.height = H; }
    ctx.clearRect(0, 0, W, H);
    const v = vid.current;
    if (v && url && v.readyState >= 2) ctx.drawImage(v, 0, 0, W, H);
    else {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1e3a'); g.addColorStop(1, '#061224');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(148,163,184,0.12)'; ctx.lineWidth = 1;
      for (let y = 0; y < H; y += H / 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    }
    drawPose(ctx, unpack(track.frames[frameAt(track.t, tt)]), 0, 0, W, H, { side: session.side });
    if (session.synthetic) {
      ctx.fillStyle = 'rgba(251,191,36,0.95)'; ctx.font = `bold ${Math.round(H / 45)}px sans-serif`;
      ctx.fillText(t('DATOS SINTÉTICOS · DEMO', 'SYNTHETIC DATA · DEMO'), W * 0.04, H * 0.045);
    }
  }, [track, url, session.side, session.synthetic, t]);

  useEffect(() => { paint(time); }, [time, paint]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const v = vid.current;
    const start = performance.now() - timeRef.current;
    if (v && url) void v.play().catch(() => setPlaying(false));
    const tick = () => {
      const tt = v && url ? v.currentTime * 1000 : performance.now() - start;
      if (tt >= dur || (v && url && v.ended)) { onTime(dur); setPlaying(false); return; }
      onTime(tt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); if (v && url) v.pause(); };
  }, [playing, dur, onTime, url]);

  const seek = (tt: number) => {
    const c = Math.max(0, Math.min(dur, tt));
    setPlaying(false);
    const v = vid.current;
    if (v && url) { v.currentTime = c / 1000; v.onseeked = () => paint(c); }
    onTime(c);
  };
  const stepFrame = (d: number) => { if (track) seek(track.t[Math.max(0, Math.min(track.t.length - 1, frameAt(track.t, time) + d))]); };

  if (!track || !track.t.length) return <p className="text-sm text-muted">{t('Esta sesión no tiene datos de pose para reproducir.', 'This session has no pose data to replay.')}</p>;
  const reps = session.reps;
  return (
    <div>
      <div className={cx('relative mx-auto overflow-hidden rounded-xl bg-navy-950', compact ? 'max-w-52' : 'max-w-sm')}>
        {url && <video ref={vid} src={url} muted playsInline preload="auto" className="hidden" onLoadedData={() => paint(time)} />}
        <canvas ref={canvas} className="mx-auto block h-auto max-h-[60vh] w-auto max-w-full" aria-label={t('Reproducción del esqueleto detectado', 'Replay of the detected skeleton')} />
        <div className="absolute right-2 top-2">{url ? <Badge tone="blue">{t('Video local', 'Local video')}</Badge> : <Badge>{t('Solo esqueleto', 'Skeleton only')}</Badge>}</div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Button variant="secondary" onClick={() => seek(0)} aria-label={t('Volver al inicio', 'Back to start')} className="!px-3"><SkipBack size={16} aria-hidden /></Button>
        <Button variant="secondary" onClick={() => stepFrame(-1)} aria-label={t('Fotograma anterior', 'Previous frame')} className="!px-3"><ChevronLeft size={16} aria-hidden /></Button>
        <Button onClick={() => { if (!playing && time >= dur - 1) onTime(0); setPlaying(!playing); }} aria-label={playing ? t('Pausar', 'Pause') : t('Reproducir', 'Play')} className="!px-4">{playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}</Button>
        <Button variant="secondary" onClick={() => stepFrame(1)} aria-label={t('Fotograma siguiente', 'Next frame')} className="!px-3"><ChevronRight size={16} aria-hidden /></Button>
        <span className="tabular ml-auto text-sm text-muted">{(time / 1000).toFixed(2)} / {(dur / 1000).toFixed(2)} s</span>
      </div>
      <input type="range" min={0} max={dur} step={10} value={Math.min(time, dur)} onChange={(e) => seek(Number(e.target.value))} className="mt-2 w-full" aria-label={t('Posición de reproducción', 'Playback position')} />
      {reps.length > 0 && !compact && (
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label={t('Ir a repetición', 'Jump to repetition')}>
          {reps.map((r) => (
            <button key={r.index} type="button" onClick={() => seek(r.startT)} className={cx('min-h-9 rounded-lg border px-2.5 text-xs font-semibold tabular', time >= r.startT && time <= r.endT ? 'border-transparent bg-navy-900 text-white dark:bg-teal-400 dark:text-navy-950' : 'border-line hover:bg-surface2')}>
              {t('Rep', 'Rep')} {r.index}{r.discarded ? ' ✕' : r.complete ? '' : ' !'}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
