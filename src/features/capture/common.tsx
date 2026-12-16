import { AlertTriangle, Gauge } from 'lucide-react';
import type { ExerciseDefinition, ExerciseParams, ModelVersion, Side } from '@/types';
import type { AnalysisResult, LiveSnapshot } from '@/engine/session/analyzer';
import type { FrameIssue } from '@/engine/quality/quality';
import { unitLabel } from '@/engine/biomechanics/signals';
import { usePrefs } from '@/i18n';
import { cx } from '@/components/ui';

export interface CaptureOutput { result: AnalysisResult; model: ModelVersion | null; video: Blob | null }
export interface CaptureProps { exercise: ExerciseDefinition; side: Side; params: ExerciseParams; onDone: (o: CaptureOutput) => void; onCancel: () => void }

export const ISSUE_TEXT: Record<FrameIssue, [string, string]> = {
  no_person: ['No se detecta a ninguna persona.', 'No person detected.'],
  low_visibility: ['Los puntos de la pierna y el pie no se ven con claridad.', 'Leg and foot landmarks are not clearly visible.'],
  out_of_frame: ['Parte de la pierna o el pie está fuera del encuadre.', 'Part of the leg or foot is out of frame.'],
  too_small: ['La pierna se ve muy pequeña: acerca la cámara.', 'The leg looks too small: move the camera closer.'],
};

export function beep(freq = 880, ms = 90) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new Ctx(); const o = ac.createOscillator(); const g = ac.createGain();
    o.frequency.value = freq; g.gain.value = 0.08; o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + ms / 1000); o.onended = () => void ac.close();
  } catch { /* audio unavailable */ }
}

/** Heads-up display shared by camera, video and demo capture. */
export function Hud({ snap, exercise, params }: { snap: LiveSnapshot | null; exercise: ExerciseDefinition; params: ExerciseParams }) {
  const { t } = usePrefs();
  const u = exercise.primary ? unitLabel(exercise.primary.unit) : '';
  const status = snap?.status ?? 'waiting';
  const label = {
    waiting: t('Buscando a la persona…', 'Looking for the person…'),
    calibrating: t('Calibrando: mantén la posición inicial', 'Calibrating: hold the start position'),
    tracking: t('Midiendo', 'Measuring'),
    low_confidence: t('No es posible medir correctamente', 'Cannot measure reliably'),
  }[status];
  const conf = Math.round((snap?.confidence ?? 0) * 100);
  return (
    <div className="grid gap-2" aria-live="polite">
      <div className={cx('flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold', status === 'tracking' ? 'border-teal-400 bg-teal-50 text-teal-950 dark:bg-teal-950 dark:text-teal-100' : status === 'low_confidence' ? 'border-red-400 bg-red-50 text-red-950 dark:bg-red-950 dark:text-red-100' : 'border-amber-400 bg-amber-50 text-amber-950 dark:bg-amber-950 dark:text-amber-100')} data-testid="hud-status" data-status={status}>
        {status === 'low_confidence' && <AlertTriangle size={16} aria-hidden />}
        <span>{label}</span>
        {status === 'calibrating' && <span className="tabular ml-auto">{Math.round((snap?.calibrationProgress ?? 0) * 100)}%</span>}
      </div>
      {snap && snap.issues.length > 0 && status !== 'tracking' && (
        <ul className="list-inside list-disc text-xs text-muted">{snap.issues.map((i) => <li key={i}>{t(...ISSUE_TEXT[i])}</li>)}</ul>
      )}
      <div className="grid grid-cols-3 gap-2 text-center">
        {exercise.mode === 'hold' ? (
          <div className="col-span-2 rounded-xl border border-line bg-surface2 p-2"><div className="text-xs text-muted">{t('Tiempo', 'Time')}</div><div className="tabular text-3xl font-bold" data-testid="hud-hold">{((snap?.holdMs ?? 0) / 1000).toFixed(1)} s</div></div>
        ) : (
          <>
            <div className="rounded-xl border border-line bg-surface2 p-2"><div className="text-xs text-muted">{t('Repeticiones', 'Repetitions')}</div><div className="tabular text-3xl font-bold" data-testid="hud-reps">{snap?.repsTotal ?? 0}{params.targetReps ? <span className="text-base text-muted">/{params.targetReps}</span> : null}</div></div>
            <div className="rounded-xl border border-line bg-surface2 p-2"><div className="text-xs text-muted">{t('Cambio actual', 'Current change')}</div><div className="tabular text-3xl font-bold">{snap?.value !== null && snap?.value !== undefined ? snap.value.toFixed(0) : '–'}{u === '°' && <span className="text-sm text-muted">°</span>}</div>{u !== '°' && <div className="whitespace-nowrap text-xs text-muted">{u}</div>}</div>
          </>
        )}
        <div className="rounded-xl border border-line bg-surface2 p-2"><div className="flex items-center justify-center gap-1 text-xs text-muted"><Gauge size={12} aria-hidden />{t('Confianza', 'Confidence')}</div><div className="tabular text-3xl font-bold">{conf}<span className="text-sm text-muted">%</span></div></div>
      </div>
      {snap?.lastRep && exercise.mode === 'reps' && (
        <p className="text-xs text-muted">{t('Última repetición', 'Last repetition')}: {snap.lastRep.amplitude.toFixed(1)} {u} · {(snap.lastRep.durationMs / 1000).toFixed(1)} s{snap.lastRep.discarded ? ` · ${t('no evaluada', 'not evaluated')}` : snap.lastRep.complete ? '' : ` · ${t('incompleta', 'incomplete')}`}</p>
      )}
    </div>
  );
}
