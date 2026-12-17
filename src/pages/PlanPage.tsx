import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, Plus, Trash2 } from 'lucide-react';
import type { ExercisePlan, PlanItem } from '@/types';
import { CATEGORY_LABEL, EXERCISES, exerciseById } from '@/data/exercises';
import { EMPTY_PLAN, getPlan, savePlan } from '@/services/db';
import { unitLabel } from '@/engine/biomechanics/signals';
import { usePrefs } from '@/i18n';
import { Button, Card, Empty, Field, inputCls, LinkButton, Notice, PageTitle } from '@/components/ui';

export default function PlanPage() {
  const { t, l } = usePrefs();
  const [sp] = useSearchParams();
  const [plan, setPlan] = useState<ExercisePlan>(EMPTY_PLAN);
  const [loaded, setLoaded] = useState(false);
  const [pick, setPick] = useState(sp.get('add') ?? '');
  const [saved, setSaved] = useState(false);
  useEffect(() => { void getPlan().then((p) => { setPlan(p); setLoaded(true); }); }, []);
  const update = (p: ExercisePlan) => { setPlan(p); setSaved(false); };
  const setItem = (i: number, patch: Partial<PlanItem>) => update({ ...plan, items: plan.items.map((it, k) => (k === i ? { ...it, ...patch } : it)) });
  const num = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));
  const available = EXERCISES.filter((e) => !plan.items.some((i) => i.exerciseId === e.id));
  if (!loaded) return <p role="status">{t('Cargando…', 'Loading…')}</p>;
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={t('Mi plan indicado', 'My prescribed plan')} subtitle={t('Registra aquí únicamente los ejercicios y objetivos que tu fisioterapeuta o médico te indicó. ReMotion AI no prescribe ni progresa ejercicios.', 'Record here only the exercises and goals your physiotherapist or physician gave you. ReMotion AI does not prescribe or progress exercises.')} actions={<LinkButton to="/intake" variant="secondary"><FileText size={16} aria-hidden />{t('Mi caso e informe', 'My case and report')}</LinkButton>} />
      {sp.get('draft') && !plan.professionalConfirmed && <div className="mb-4"><Notice tone="warn" title={t('Borrador pendiente de confirmación', 'Draft awaiting confirmation')}>{t('Se agregaron ejercicios desde «Mi caso e informe». Revísalos con tu fisioterapeuta o médico, quita los que no correspondan y marca la confirmación para poder registrarlos.', 'Exercises were added from "My case and report". Review them with your physiotherapist or physician, remove any that do not apply, and tick the confirmation to be able to log them.')}</Notice></div>}
      <Card className="mb-4 grid gap-3">
        <label className="flex items-start gap-2 text-sm font-medium">
          <input type="checkbox" className="mt-1 h-4 w-4" checked={plan.professionalConfirmed} onChange={(e) => update({ ...plan, professionalConfirmed: e.target.checked })} data-testid="plan-confirm" />
          <span>{t('Confirmo que estos ejercicios y objetivos me fueron indicados por un profesional de salud para mi caso.', 'I confirm these exercises and goals were indicated by a health professional for my case.')}</span>
        </label>
        <Field label={t('Profesional (opcional)', 'Professional (optional)')} hint={t('solo se guarda en este dispositivo', 'stored only on this device')}><input className={inputCls} value={plan.professionalName} onChange={(e) => update({ ...plan, professionalName: e.target.value })} /></Field>
      </Card>
      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-56 flex-1"><Field label={t('Agregar ejercicio indicado', 'Add indicated exercise')}>
            <select className={inputCls} value={pick} onChange={(e) => setPick(e.target.value)} data-testid="plan-pick">
              <option value="">{t('Selecciona…', 'Select…')}</option>
              {(['mobility', 'strength', 'functional', 'balance'] as const).map((cat) => <optgroup key={cat} label={l(CATEGORY_LABEL[cat])}>{available.filter((e) => e.category === cat).map((e) => <option key={e.id} value={e.id}>{l(e.name)}</option>)}</optgroup>)}
            </select></Field></div>
          <Button data-testid="plan-add" disabled={!pick || !available.some((e) => e.id === pick)} onClick={() => { update({ ...plan, items: [...plan.items, { exerciseId: pick, side: 'right', params: {}, weeklyFrequency: null, note: '' }] }); setPick(''); }}><Plus size={16} aria-hidden />{t('Agregar', 'Add')}</Button>
        </div>
      </Card>
      {plan.items.length === 0 ? <Empty title={t('Tu plan está vacío', 'Your plan is empty')}>{t('Agrega los ejercicios que te indicaron para poder registrarlos con cámara o video.', 'Add the exercises you were given so you can log them with camera or video.')}</Empty> : (
        <ul className="grid gap-3">
          {plan.items.map((it, i) => {
            const ex = exerciseById(it.exerciseId); if (!ex) return null;
            const u = ex.primary ? unitLabel(ex.primary.unit) : '';
            return (
              <li key={it.exerciseId}><Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">{l(ex.name)}</h2>
                  <div className="flex gap-2"><LinkButton to={`/session/${ex.id}`} variant="secondary">{t('Iniciar', 'Start')}</LinkButton><Button variant="ghost" aria-label={`${t('Quitar', 'Remove')} ${l(ex.name)}`} onClick={() => update({ ...plan, items: plan.items.filter((_, k) => k !== i) })}><Trash2 size={16} aria-hidden /></Button></div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <Field label={t('Lado', 'Side')}><select className={inputCls} value={it.side} onChange={(e) => setItem(i, { side: e.target.value as PlanItem['side'] })}><option value="right">{t('Derecho', 'Right')}</option><option value="left">{t('Izquierdo', 'Left')}</option><option value="both">{t('Ambos', 'Both')}</option></select></Field>
                  <Field label={t('Días/semana', 'Days/week')}><input inputMode="numeric" className={inputCls} value={it.weeklyFrequency ?? ''} onChange={(e) => setItem(i, { weeklyFrequency: num(e.target.value) })} /></Field>
                  {ex.mode === 'reps' && <>
                    <Field label={t('Repeticiones', 'Repetitions')}><input inputMode="numeric" className={inputCls} value={it.params.targetReps ?? ''} onChange={(e) => setItem(i, { params: { ...it.params, targetReps: num(e.target.value) } })} /></Field>
                    <Field label={`${t('Rango', 'Range')} (${u})`}><input inputMode="decimal" className={inputCls} value={it.params.targetRom ?? ''} onChange={(e) => setItem(i, { params: { ...it.params, targetRom: num(e.target.value) } })} /></Field>
                    <Field label={t('Tempo (s)', 'Tempo (s)')}><input inputMode="decimal" className={inputCls} value={it.params.targetTempoMs ? it.params.targetTempoMs / 1000 : ''} onChange={(e) => { const v = num(e.target.value); setItem(i, { params: { ...it.params, targetTempoMs: v ? v * 1000 : null } }); }} /></Field>
                  </>}
                  {ex.mode === 'hold' && <Field label={t('Tiempo (s)', 'Time (s)')}><input inputMode="decimal" className={inputCls} value={it.params.targetHoldMs ? it.params.targetHoldMs / 1000 : ''} onChange={(e) => { const v = num(e.target.value); setItem(i, { params: { ...it.params, targetHoldMs: v ? v * 1000 : null } }); }} /></Field>}
                </div>
                <div className="mt-3"><Field label={t('Indicaciones del profesional', 'Professional instructions')}><input className={inputCls} value={it.note} onChange={(e) => setItem(i, { note: e.target.value })} /></Field></div>
              </Card></li>
            );
          })}
        </ul>
      )}
      <div className="mt-4 flex items-center gap-3">
        <Button onClick={async () => { await savePlan(plan); setSaved(true); }} data-testid="plan-save">{t('Guardar plan', 'Save plan')}</Button>
        {saved && <span className="text-sm" role="status">✓ {t('Plan guardado en este dispositivo', 'Plan saved on this device')}</span>}
      </div>
      {!plan.professionalConfirmed && plan.items.length > 0 && <div className="mt-4"><Notice tone="warn">{t('Marca la confirmación profesional para habilitar el registro con cámara, video o manual.', 'Tick the professional confirmation to enable camera, video or manual logging.')}</Notice></div>}
    </div>
  );
}
