import type { ExerciseDefinition, Session } from '@/types';
import { unitLabel } from '@/engine/biomechanics/signals';
import { usePrefs } from '@/i18n';
import { Badge, ObservationTag, Stat, cx, obsTone } from '@/components/ui';

export const fmt = (v: number | null | undefined, d = 1) => (v === null || v === undefined || Number.isNaN(v) ? '–' : v.toFixed(d));
export const unitOf = (ex: ExerciseDefinition | undefined) => (ex?.primary ? unitLabel(ex.primary.unit) : '');

export function SourceBadge({ s }: { s: Session }) {
  const { t } = usePrefs();
  if (s.synthetic) return <Badge tone="amber">{t('Demo · datos sintéticos', 'Demo · synthetic data')}</Badge>;
  return <Badge tone="blue">{{ camera: t('Cámara', 'Camera'), video: t('Video', 'Video'), manual: t('Registro manual', 'Manual log'), demo: 'Demo' }[s.source]}</Badge>;
}

export function GradeBadge({ s }: { s: Session }) {
  const { t } = usePrefs();
  if (!s.quality) return null;
  const g = s.quality.grade;
  const label = { good: t('Captura buena', 'Good capture'), fair: t('Captura aceptable', 'Fair capture'), poor: t('Captura deficiente', 'Poor capture') }[g];
  return <Badge tone={g === 'good' ? 'teal' : g === 'fair' ? 'amber' : 'red'}>{g === 'good' ? '●' : g === 'fair' ? '◐' : '○'} {label}</Badge>;
}

export function MetricGrid({ s, ex }: { s: Session; ex: ExerciseDefinition }) {
  const { t } = usePrefs();
  const m = s.metrics, u = unitOf(ex);
  if (s.source === 'manual') return <div className="grid grid-cols-2 gap-2"><Stat label={t('Repeticiones (manual)', 'Repetitions (manual)')} value={s.manual?.reps ?? 0} /><Stat label={t('Series (manual)', 'Sets (manual)')} value={s.manual?.sets ?? 1} /></div>;
  if (ex.mode === 'hold') return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat label={t('Tiempo medido', 'Measured time')} value={fmt((m.hold?.durationMs ?? 0) / 1000)} unit="s" />
      <Stat label={t('Intervalo estable más largo', 'Longest stable interval')} value={fmt((m.hold?.longestStableMs ?? 0) / 1000)} unit="s" />
      <Stat label={t('Oscilación visible (RMS)', 'Visible sway (RMS)')} value={fmt(m.hold?.swayRms, 2)} unit={u} />
      <Stat label={t('Desplazamientos amplios', 'Large displacements')} value={m.hold?.lossEvents.length ?? 0} />
    </div>
  );
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat label={t('Repeticiones', 'Repetitions')} value={m.repsTotal} hint={`${m.repsComplete} ${t('completas', 'complete')} · ${m.repsIncomplete} ${t('incompletas', 'incomplete')}`} />
      <Stat label={t('Recorrido medio estimado', 'Mean estimated excursion')} value={fmt(m.romMean)} unit={u} hint={m.romMin !== null ? `${fmt(m.romMin)}–${fmt(m.romMax)} ${u}` : undefined} />
      <Stat label={t('Tempo medio', 'Mean tempo')} value={fmt(m.tempoMeanMs !== null ? m.tempoMeanMs / 1000 : null)} unit="s" hint={m.tempoCv !== null ? `${t('variabilidad', 'variability')} ${Math.round(m.tempoCv * 100)}%` : undefined} />
      <Stat label={t('Variabilidad del recorrido', 'Excursion variability')} value={m.romCv !== null ? Math.round(m.romCv * 100) : '–'} unit="%" hint={t('coef. de variación', 'coeff. of variation')} />
      <Stat label={t('Tiempo en movimiento', 'Time under movement')} value={fmt(m.timeUnderMovementMs / 1000)} unit="s" hint={`${t('de', 'of')} ${fmt(m.durationMs / 1000)} s`} />
      <Stat label={t('Reps con posible compensación', 'Reps with possible compensation')} value={m.compensationRate !== null ? Math.round(m.compensationRate * 100) : '–'} unit="%" />
    </div>
  );
}

export function Observations({ s }: { s: Session }) {
  const { t, l } = usePrefs();
  if (!s.observations.length) return <p className="text-sm text-muted">{t('Sin observaciones para esta sesión.', 'No observations for this session.')}</p>;
  return (
    <ul className="grid gap-2">
      {s.observations.map((o) => (
        <li key={o.id} className={cx('rounded-xl border p-3', obsTone(o.kind))} data-obs={o.id}>
          <ObservationTag kind={o.kind} />
          <p className="mt-1.5 text-sm font-medium">{l(o.text)}</p>
          <details className="mt-1 text-xs">
            <summary className="cursor-pointer underline">{t('¿De dónde sale esto?', 'Where does this come from?')}</summary>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 tabular">
              <dt>{t('Métrica', 'Metric')}</dt><dd><code>{o.metric}</code></dd>
              <dt>{t('Regla', 'Rule')}</dt><dd><code>{o.rule}</code></dd>
              <dt>{t('Umbral', 'Threshold')}</dt><dd>{o.threshold ?? '–'}</dd>
              <dt>{t('Valor', 'Value')}</dt><dd>{o.value === null ? '–' : Math.round(o.value * 100) / 100}</dd>
              <dt>{t('Evidencia', 'Evidence')}</dt><dd>{o.evidence.reps?.length ? `${t('reps', 'reps')} ${o.evidence.reps.join(', ')}` : o.evidence.window ? `${(o.evidence.window[0] / 1000).toFixed(1)}–${(o.evidence.window[1] / 1000).toFixed(1)} s` : t('sesión completa', 'whole session')}</dd>
              <dt>{t('Confianza', 'Confidence')}</dt><dd>{Math.round(o.confidence * 100)}%</dd>
            </dl>
          </details>
        </li>
      ))}
    </ul>
  );
}

export function ScoreCard({ s }: { s: Session }) {
  const { t } = usePrefs();
  const sc = s.score;
  if (!sc) return null;
  const names: Record<string, [string, string]> = { completion: ['Repeticiones completas', 'Complete repetitions'], range: ['Rango vs. objetivo', 'Range vs. goal'], tempo: ['Tempo vs. objetivo', 'Tempo vs. goal'], consistency: ['Consistencia del recorrido', 'Excursion consistency'], control: ['Sin compensaciones detectadas', 'No compensations detected'], stability: ['Estabilidad visible', 'Visible stability'], duration: ['Tiempo vs. objetivo', 'Time vs. goal'] };
  const why: Record<string, [string, string]> = { capture_quality: ['la calidad de captura fue deficiente', 'capture quality was poor'], insufficient_reps: ['hay menos de 3 repeticiones evaluables', 'fewer than 3 evaluable repetitions'], insufficient_data: ['no hay suficientes mediciones válidas', 'not enough valid measurements'], manual: ['es un registro manual', 'it is a manual log'] };
  return (
    <div>
      <div className="flex items-baseline gap-3">
        <div className="tabular text-4xl font-bold" data-testid="score">{sc.evaluable ? sc.total : t('No evaluable', 'Not evaluable')}{sc.evaluable && <span className="text-base text-muted">/100</span>}</div>
        <Badge tone="amber">{t('Experimental', 'Experimental')}</Badge>
      </div>
      {!sc.evaluable && <p className="mt-1 text-sm text-muted">{t('No se calcula porque ', 'Not computed because ')}{t(...(why[sc.reasonNotEvaluable ?? 'insufficient_data'] ?? why.insufficient_data))}.</p>}
      {sc.evaluable && (
        <table className="mt-3 w-full text-sm">
          <caption className="sr-only">{t('Desglose del puntaje', 'Score breakdown')}</caption>
          <thead><tr className="text-left text-xs text-muted"><th className="py-1 font-medium">{t('Componente', 'Component')}</th><th className="font-medium">{t('Peso', 'Weight')}</th><th className="font-medium">{t('Valor', 'Value')}</th></tr></thead>
          <tbody>
            {sc.components.map((c) => (
              <tr key={c.id} className="border-t border-line">
                <td className="py-1.5">{t(...(names[c.id] ?? [c.id, c.id]))}<div className="text-xs text-muted"><code>{c.detail}</code></div></td>
                <td className="tabular">{c.weight}</td>
                <td className="tabular">{c.value === null ? <span className="text-muted">{t('sin objetivo', 'no goal set')}</span> : `${Math.round(c.value * 100)}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-2 text-xs text-muted">{t('Indica cumplimiento de objetivos técnicos configurados, no porcentaje de recuperación. Pesos experimentales sin validación clínica (editables en Ajustes). Los componentes sin objetivo no cuentan.', 'Reflects compliance with configured technical goals, not a recovery percentage. Experimental weights without clinical validation (editable in Settings). Components without a goal are excluded.')}</p>
    </div>
  );
}

export function QualityCard({ s }: { s: Session }) {
  const { t } = usePrefs();
  const q = s.quality;
  if (!q) return <p className="text-sm text-muted">{t('Registro manual: sin datos de captura.', 'Manual log: no capture data.')}</p>;
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-2"><GradeBadge s={s} /></div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular sm:grid-cols-3">
        <div><dt className="text-xs text-muted">{t('Fotogramas válidos', 'Valid frames')}</dt><dd>{q.framesValid}/{q.framesTotal}</dd></div>
        <div><dt className="text-xs text-muted">{t('Cobertura', 'Coverage')}</dt><dd>{Math.round(q.coverage * 100)}%</dd></div>
        <div><dt className="text-xs text-muted">{t('Confianza media', 'Mean confidence')}</dt><dd>{Math.round(q.meanConfidence * 100)}%</dd></div>
        <div><dt className="text-xs text-muted">{t('Fotogramas/s analizados', 'Analysed frames/s')}</dt><dd>{fmt(q.fps)}</dd></div>
        <div><dt className="text-xs text-muted">{t('Reps evaluables / descartadas', 'Reps evaluable / discarded')}</dt><dd>{q.repsEvaluable} / {q.repsDiscarded}</dd></div>
        <div><dt className="text-xs text-muted">{t('Saltos descartados', 'Discarded jumps')}</dt><dd>{q.discardedJumps}</dd></div>
        <div className="col-span-2 sm:col-span-3"><dt className="text-xs text-muted">{t('Modelo · método', 'Model · method')}</dt><dd className="break-words">{s.model ? `${s.model.model} (${s.model.delegate})` : t('sin modelo (figura sintética)', 'no model (synthetic figure)')} · metrics v{s.metricsVersion} · {s.filter.type}</dd></div>
      </dl>
    </div>
  );
}

export function RepTable({ s, ex, onPick }: { s: Session; ex: ExerciseDefinition; onPick?: (t: number) => void }) {
  const { t } = usePrefs();
  const u = unitOf(ex);
  if (!s.reps.length) return null;
  const max = Math.max(...s.reps.map((r) => r.amplitude), 1);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-sm tabular">
        <caption className="sr-only">{t('Detalle por repetición', 'Per-repetition detail')}</caption>
        <thead><tr className="text-left text-xs text-muted">
          <th className="py-1 font-medium">#</th><th className="font-medium">{t('Amplitud', 'Amplitude')} ({u})</th><th className="font-medium">{t('Duración', 'Duration')}</th><th className="font-medium">{t('Ida / pausa / vuelta', 'Out / hold / return')}</th><th className="font-medium">{t('Estado', 'Status')}</th>
        </tr></thead>
        <tbody>
          {s.reps.map((r) => (
            <tr key={r.index} className="border-t border-line">
              <td className="py-1.5">{onPick ? <button type="button" className="font-semibold underline" onClick={() => onPick(r.startT)} aria-label={`${t('Ir a la repetición', 'Go to repetition')} ${r.index}`}>{r.index}</button> : r.index}</td>
              <td><div className="flex items-center gap-2"><span className="w-10">{fmt(r.amplitude)}</span><span className="h-2 flex-1 rounded bg-surface2" aria-hidden><span className="block h-2 rounded bg-accent" style={{ width: `${Math.min(100, (r.amplitude / max) * 100)}%` }} /></span></div></td>
              <td>{fmt(r.durationMs / 1000)} s</td>
              <td>{fmt(r.outMs / 1000)} / {fmt(r.holdMs / 1000)} / {fmt(r.returnMs / 1000)} s</td>
              <td>
                {r.discarded ? <Badge>✕ {t('No evaluada', 'Not evaluated')}</Badge> : r.complete ? <Badge tone="teal">✓ {t('Completa', 'Complete')}</Badge> : <Badge tone="amber">! {r.incompleteReason === 'no_full_return' ? t('Sin retorno completo', 'No full return') : t('Amplitud baja', 'Low amplitude')}</Badge>}
                {r.compensations.length > 0 && <span className="ml-1"><Badge tone="amber">{t('Compensación', 'Compensation')}</Badge></span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
