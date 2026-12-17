import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { ExerciseDefinition, Side } from '@/types';
import { generateSynthetic } from '@/engine/pose/synthetic';
import { drawPose } from '@/utils/drawPose';
import { usePrefs } from '@/i18n';

const LOOP_REPS = [
  { amp: 1, outMs: 1500, holdMs: 700, returnMs: 1700, restMs: 900 },
  { amp: 1, outMs: 1500, holdMs: 700, returnMs: 1700, restMs: 900 },
];

/**
 * Looping schematic of the movement, drawn from the same kinematic generator used by
 * the demo. It is an illustration of the movement pattern, not a recording of a person
 * and not an instruction about how far or how fast anyone should move.
 */
export function ExerciseAnimation({ exercise, side }: { exercise: ExerciseDefinition; side: Side }) {
  const { t } = usePrefs();
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [playing, setPlaying] = useState(!reduce);
  const frames = useMemo(() => (exercise.synth
    ? generateSynthetic({ script: exercise.synth, side, reps: LOOP_REPS, noise: 0, seed: 3, leadMs: 700, holdMs: 6000, swayAmp: 1.2, width: 720, height: 720 }).frames
    : []), [exercise.synth, side]);
  const pos = useRef(0);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || frames.length === 0) return;
    const ctx = cv.getContext('2d')!;
    cv.width = 720; cv.height = 720;
    const total = frames[frames.length - 1].t;
    const draw = (ms: number) => {
      const f = frames[Math.min(frames.length - 1, Math.round((ms / total) * (frames.length - 1)))];
      const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#0b1e3a'); g.addColorStop(1, '#061224');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 720);
      drawPose(ctx, f.landmarks, 0, 0, 720, 720, { side });
      ctx.fillStyle = 'rgba(226,232,240,0.9)'; ctx.font = 'bold 20px sans-serif';
      ctx.fillText(t('ILUSTRACIÓN ESQUEMÁTICA', 'SCHEMATIC ILLUSTRATION'), 24, 36);
      ctx.fillStyle = 'rgba(45,212,191,0.9)'; ctx.fillRect(0, 712, 720 * (ms / total), 8);
    };
    if (!playing) { draw(pos.current); return; }
    let raf = 0, last = performance.now();
    const tick = (now: number) => { pos.current = (pos.current + (now - last)) % total; last = now; draw(pos.current); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frames, playing, side, t]);

  if (frames.length === 0) return null;
  return (
    <figure className="grid gap-2" data-testid="exercise-animation">
      <div className="relative mx-auto w-full max-w-xs overflow-hidden rounded-2xl bg-navy-950">
        <canvas ref={canvas} className="block h-auto w-full" role="img" aria-label={t('Animación esquemática del movimiento del ejercicio', 'Schematic animation of the exercise movement')} />
        <button type="button" onClick={() => setPlaying(!playing)} aria-pressed={playing} aria-label={playing ? t('Pausar animación', 'Pause animation') : t('Reproducir animación', 'Play animation')}
          className="absolute bottom-4 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-navy-950 hover:bg-white">
          {playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
        </button>
      </div>
      <figcaption className="text-xs text-muted">{t('Figura generada por computadora que ilustra el patrón del movimiento. La amplitud y la velocidad son solo de ejemplo: sigue las que te indicó tu profesional.', 'Computer-generated figure illustrating the movement pattern. Range and speed are examples only: follow those given by your professional.')}</figcaption>
    </figure>
  );
}
