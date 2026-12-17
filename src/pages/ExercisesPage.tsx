import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Camera, ClipboardPen, FileVideo, PlayCircle } from 'lucide-react';
import type { ExerciseDefinition, ExercisePlan } from '@/types';
import { CATEGORY_LABEL, EXERCISES, exerciseById } from '@/data/exercises';
import { refById } from '@/data/references';
import { SIGNALS } from '@/engine/biomechanics/signals';
import { getPlan } from '@/services/db';
import { ExerciseAnimation } from '@/components/ExerciseAnimation';
import { usePrefs } from '@/i18n';
import { Badge, Card, LinkButton, Notice, PageTitle } from '@/components/ui';
import { AnatomyDiagram } from '@/components/AnatomyDiagram';

export function StatusBadge({ ex }: { ex: ExerciseDefinition }) {
  const { t } = usePrefs();
  if (ex.status === 'engine_tested_synthetic') return <Badge tone="teal">✓ {t('Medición automática (beta)', 'Automatic measurement (beta)')}</Badge>;
  if (ex.status === 'experimental') return <Badge tone="amber">△ {t('Experimental', 'Experimental')}</Badge>;
  return <Badge>✎ {t('Registro manual', 'Manual log')}</Badge>;
}

export default function ExercisesPage() {
  const { t, l } = usePrefs();
  const [plan, setPlan] = useState<ExercisePlan | null>(null);
  useEffect(() => { void getPlan().then(setPlan); }, []);
  return (
    <div>
      <PageTitle title={t('Biblioteca de ejercicios de tobillo', 'Ankle exercise library')} subtitle={t('Catálogo educativo. Que un ejercicio aparezca aquí no significa que sea adecuado para ti o para tu etapa: sigue siempre la indicación de tu profesional.', 'Educational catalogue. An exercise being listed does not mean it suits you or your stage: always follow your professional\'s indication.')} />
      {(['mobility', 'strength', 'functional', 'balance'] as const).map((cat) => (
        <section key={cat} className="mb-6" aria-labelledby={`cat-${cat}`}>
          <h2 id={`cat-${cat}`} className="mb-2 text-lg font-bold">{l(CATEGORY_LABEL[cat])}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {EXERCISES.filter((e) => e.category === cat).map((e) => (
              <li key={e.id}><Link to={`/exercises/${e.id}`} className="block h-full rounded-2xl border border-line bg-surface p-4 shadow-sm hover:border-accent" data-testid={`ex-${e.id}`}>
                <div className="flex flex-wrap gap-1.5"><StatusBadge ex={e} />{plan?.items.some((i) => i.exerciseId === e.id) && <Badge tone="blue">{t('En mi plan', 'In my plan')}</Badge>}</div>
                <h3 className="mt-2 font-semibold">{l(e.name)}</h3>
                <p className="mt-1 text-sm text-muted">{l(e.goal)}</p>
                <p className="mt-2 text-xs text-muted">{e.view === 'sagittal' ? t('Vista lateral', 'Side view') : t('Vista frontal', 'Front view')} · {l(e.equipment)}</p>
              </Link></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function ExerciseDetailPage() {
  const { id } = useParams();
  const { t, l } = usePrefs();
  const ex = exerciseById(id ?? '');
  if (!ex) return <Navigate to="/exercises" replace />;
  const row = (label: string, value: string) => (<div className="border-t border-line py-2 sm:grid sm:grid-cols-3 sm:gap-3"><dt className="text-sm font-medium text-muted">{label}</dt><dd className="text-sm sm:col-span-2">{value}</dd></div>);
  const manual = ex.mode === 'manual';
  return (
    <div>
      <PageTitle title={l(ex.name)} subtitle={l(ex.goal)} />
      <div className="mb-4 flex flex-wrap gap-2"><StatusBadge ex={ex} /><Badge>{l(CATEGORY_LABEL[ex.category])}</Badge><Badge tone="blue">{ex.view === 'sagittal' ? t('Vista lateral', 'Side view') : t('Vista frontal', 'Front view')}</Badge><Badge>{t('No validado clínicamente', 'Not clinically validated')}</Badge></div>
      <div className="no-print mb-5 flex flex-wrap gap-2">
        {!manual && <LinkButton to={`/session/${ex.id}?mode=camera`}><Camera size={16} aria-hidden />{t('Cámara en vivo', 'Live camera')}</LinkButton>}
        {!manual && <LinkButton to={`/session/${ex.id}?mode=video`} variant="secondary"><FileVideo size={16} aria-hidden />{t('Analizar video', 'Analyse video')}</LinkButton>}
        {!manual && <LinkButton to={`/session/${ex.id}?mode=demo`} variant="secondary"><PlayCircle size={16} aria-hidden />{t('Ver demo', 'Watch demo')}</LinkButton>}
        <LinkButton to={`/session/${ex.id}?mode=manual`} variant="secondary"><ClipboardPen size={16} aria-hidden />{t('Registro manual', 'Manual log')}</LinkButton>
      </div>
      {ex.synth && <Card className="mb-4"><h2 className="mb-3 font-semibold">{t('Así es el movimiento', 'What the movement looks like')}</h2><ExerciseAnimation exercise={ex} side="right" /></Card>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 font-semibold">{t('Ficha del ejercicio', 'Exercise sheet')}</h2>
          <dl>
            {row('ID', ex.id)}
            {row(t('Descripción', 'Description'), l(ex.description))}
            {row(t('Equipamiento', 'Equipment'), l(ex.equipment))}
            {row(t('Posición inicial', 'Start position'), l(ex.startPosition))}
            {row(t('Movimiento', 'Movement'), l(ex.movement))}
            {row(t('Articulaciones', 'Joints'), l(ex.joints))}
            {row(t('Compensaciones observables', 'Observable compensations'), l(ex.compensationsText))}
            {row(t('Puntos anatómicos necesarios', 'Required landmarks'), ex.requiredLandmarks.join(', ') + (ex.bilateralLandmarks ? ` (${t('ambos lados', 'both sides')})` : ''))}
            {row(t('Métricas disponibles', 'Available metrics'), ex.primary ? [ex.primary.signal, ...ex.secondary].map((s) => l(SIGNALS[s].label)).join(' · ') : t('Ninguna (registro manual)', 'None (manual log)'))}
            {row(t('Parámetros configurables', 'Configurable parameters'), ex.mode === 'reps' ? t('Repeticiones, rango y tempo objetivo; umbrales de inicio, mínimo e histéresis.', 'Target reps, range and tempo; start, minimum and hysteresis thresholds.') : ex.mode === 'hold' ? t('Tiempo objetivo; umbral de pérdida de posición.', 'Target time; loss-of-position threshold.') : t('Repeticiones y series (manual).', 'Reps and sets (manual).'))}
            {row(t('Estado', 'Status'), { engine_tested_synthetic: t('Motor verificado con secuencias sintéticas; sin validación clínica ni con sujetos reales.', 'Engine verified on synthetic sequences; no clinical or real-subject validation.'), experimental: t('Experimental: la señal no es fiable con ruido realista.', 'Experimental: the signal is not reliable under realistic noise.'), manual_only: t('Solo registro manual.', 'Manual logging only.') }[ex.status])}
          </dl>
          <div className="mt-3 grid gap-2"><Notice tone="info" title={t('Limitaciones de la medición', 'Measurement limitations')}>{l(ex.limitations)}</Notice><Notice tone="warn" title={t('Advertencias', 'Warnings')}>{l(ex.warnings)}</Notice></div>
        </Card>
        <div className="grid content-start gap-4">
          <Card><h2 className="mb-3 font-semibold">{t('Anatomía funcional asociada', 'Associated functional anatomy')}</h2><AnatomyDiagram highlight={ex.muscles} /></Card>
          <Card>
            <h2 className="mb-2 font-semibold">{t('Referencias', 'References')}</h2>
            <ol className="list-inside list-decimal space-y-1.5 text-sm">
              {ex.references.map((r) => { const ref = refById(r); return ref ? <li key={r}>{ref.citation}{ref.doi && <> <span className="text-muted">doi:{ref.doi}</span></>}</li> : null; })}
            </ol>
            <p className="mt-2 text-xs text-muted">{t('Las referencias contextualizan el ejercicio; no validan las mediciones de esta app.', 'References give context for the exercise; they do not validate this app\'s measurements.')}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
