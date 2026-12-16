import { useEffect, useRef, useState } from 'react';
import { FastForward, X } from 'lucide-react';
import { SessionAnalyzer, type LiveSnapshot } from '@/engine/session/analyzer';
import { generateSynthetic } from '@/engine/pose/synthetic';
import { drawPose } from '@/utils/drawPose';
import { usePrefs } from '@/i18n';
import { Button, Notice } from '@/components/ui';
import { Hud, beep, type CaptureProps } from './common';

/**
 * Demo mode: a synthetic kinematic figure (clearly labelled) is streamed through
 * the SAME analysis engine used for real captures. No pose model is involved and
 * results are never presented as real measurements.
 */
export function DemoCapture({ exercise, side, params, onDone, onCancel }: CaptureProps) {
  const { t, prefs } = usePrefs();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [snap, setSnap] = useState<LiveSnapshot | null>(null);
  const skip = useRef(false);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const { frames } = generateSynthetic({ script: exercise.synth, side, seed: Math.floor(Math.random() * 1e6), holdMs: 12000, width: 1080, height: 1080 });
    const an = new SessionAnalyzer({ exercise, side, params, filter: prefs.filter, minVisibility: prefs.minVisibility });
    let i = 0, raf = 0, lastHud = 0;
    const t0 = performance.now();
    const cv = canvas.current!; const ctx = cv.getContext('2d')!;
    cv.width = frames[0].width; cv.height = frames[0].height;
    const tick = () => {
      const now = performance.now() - t0;
      let s: LiveSnapshot | null = null;
      while (i < frames.length && (skip.current || frames[i].t <= now)) { s = an.push(frames[i]); if (s.newRep && prefs.sound && !skip.current) beep(); i++; }
      const f = frames[Math.max(0, i - 1)];
      const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#0b1e3a'); g.addColorStop(1, '#061224');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = 'rgba(148,163,184,0.12)';
      for (let y = 0; y < cv.height; y += cv.height / 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cv.width, y); ctx.stroke(); }
      drawPose(ctx, f.landmarks, 0, 0, cv.width, cv.height, { side });
      ctx.fillStyle = 'rgba(251,191,36,0.95)'; ctx.font = `bold ${Math.round(cv.height / 45)}px sans-serif`;
      ctx.fillText(t('DATOS SINTÉTICOS · DEMO', 'SYNTHETIC DATA · DEMO'), cv.width * 0.04, cv.height * 0.045);
      if (s && (now - lastHud > 100 || s.newRep)) { setSnap(s); lastHud = now; }
      if (i >= frames.length) { done.current({ result: an.finalize(), model: null, video: null }); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // The demo run is created once per mount on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl bg-navy-950"><canvas ref={canvas} className="mx-auto block h-auto max-h-[52vh] w-auto max-w-full" aria-label={t('Figura sintética de demostración', 'Synthetic demo figure')} /></div>
      <div className="grid content-start gap-3">
        <Notice tone="warn" title={t('Modo demostración', 'Demo mode')}>
          {t('Estás viendo una figura generada por computadora con movimientos programados (incluye a propósito una repetición incompleta, una rápida y una con compensación). No son mediciones de una persona real.',
            'You are watching a computer-generated figure with scripted movements (it deliberately includes one incomplete, one fast and one compensated repetition). These are not measurements of a real person.')}
        </Notice>
        <Hud snap={snap} exercise={exercise} params={params} />
        <div className="flex gap-2">
          <Button onClick={() => { skip.current = true; }} data-testid="demo-skip"><FastForward size={16} aria-hidden />{t('Ir a resultados', 'Skip to results')}</Button>
          <Button variant="secondary" onClick={onCancel}><X size={16} aria-hidden />{t('Cancelar', 'Cancel')}</Button>
        </div>
      </div>
    </div>
  );
}
