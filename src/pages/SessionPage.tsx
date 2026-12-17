import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Camera, ClipboardPen, FileVideo, PlayCircle, Save } from 'lucide-react';
import { exerciseById } from '@/data/exercises';
import type { ExerciseParams, ExercisePlan, PainLog, Session, Side, SourceKind } from '@/types';
import { METRICS_VERSION, SCHEMA_VERSION } from '@/types';
import { composeSession, EMPTY_PAIN, newId } from '@/engine/session/build';
import { getPlan, listSessions, saveSession, saveVideo } from '@/services/db';
import { unitLabel } from '@/engine/biomechanics/signals';
import { ExerciseAnimation } from '@/components/ExerciseAnimation';
import { usePrefs } from '@/i18n';
import { Badge, Button, Card, Field, inputCls, Notice, PageTitle, Scale } from '@/components/ui';
import { CameraCapture } from '@/features/capture/CameraCapture';
import { VideoCapture } from '@/features/capture/VideoCapture';
import { DemoCapture } from '@/features/capture/DemoCapture';
import type { CaptureOutput } from '@/features/capture/common';

type Stage = 'setup' | 'capture' | 'wrapup';

export default function SessionPage() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { t, l, prefs } = usePrefs();
  const ex = exerciseById(id ?? '');
  const [stage, setStage] = useState<Stage>('setup');
  const [source, setSource] = useState<SourceKind>((sp.get('mode') as SourceKind) || 'camera');
  const [side, setSide] = useState<Side>(prefs.defaultSide);
  const [params, setParams] = useState<ExerciseParams | null>(ex ? ex.defaults : null);
  const [pain, setPain] = useState<PainLog>(EMPTY_PAIN);
  const [plan, setPlan] = useState<ExercisePlan | null>(null);
  const [out, setOut] = useState<CaptureOutput | null>(null);
  const [manual, setManual] = useState({ reps: 10, sets: 1 });
  const [setNumber, setSetNumber] = useState(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void getPlan().then((p) => {
      setPlan(p);
      const item = p.items.find((i) => i.exerciseId === id);
      if (item && ex) {
        setParams({ ...ex.defaults, ...item.params });
        if (item.side !== 'both') setSide(item.side);
      }
    });
    void listSessions().then((all) => {
      const today = new Date().toISOString().slice(0, 10);
      setSetNumber(all.filter((s) => s.exerciseId === id && s.createdAt.slice(0, 10) === today && !s.synthetic).length + 1);
    });
  }, [id, ex]);

  const inPlan = useMemo(() => !!plan?.professionalConfirmed && plan.items.some((i) => i.exerciseId === id), [plan, id]);
  if (!ex || !params) return <Navigate to="/exercises" replace />;
  if (!prefs.onboarded) return <Navigate to={`/onboarding?next=${encodeURIComponent(`/session/${ex.id}?mode=${source}`)}`} replace />;
  const u = ex.primary ? unitLabel(ex.primary.unit) : '';
  const manualOnly = ex.mode === 'manual';
  const effSource: SourceKind = manualOnly && source !== 'demo' ? 'manual' : source;
  const needsPlan = effSource !== 'demo' && !inPlan;
  const num = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));

  const save = async () => {
    setSaving(true);
    let session: Session;
    if (effSource === 'manual' || !out) {
      session = {
        id: newId(), schemaVersion: SCHEMA_VERSION, metricsVersion: METRICS_VERSION, createdAt: new Date().toISOString(), exerciseId: ex.id, side, view: ex.view,
        source: 'manual', synthetic: false, setNumber, params, model: null, filter: prefs.filter, calibration: null, reps: [],
        metrics: { repsTotal: manual.reps, repsComplete: 0, repsIncomplete: 0, durationMs: 0, timeUnderMovementMs: 0, tempoMeanMs: null, tempoCv: null, romMean: null, romMax: null, romMin: null, romCv: null, amplitudeMean: null, compensationRate: null, hold: null },
        quality: null, observations: [], score: null, pain, series: null, poseTrack: null, hasVideo: false, therapistNote: '', manual,
      };
    } else {
      session = composeSession({ exercise: ex, side, source: effSource, params, result: out.result, pain, model: out.model, filter: prefs.filter, weights: prefs.scoreWeights, setNumber, hasVideo: !!out.video });
      if (out.video) await saveVideo(session.id, out.video);
    }
    await saveSession(session);
    nav(`/results/${session.id}`, { replace: true });
  };

  if (stage === 'capture' && effSource !== 'manual') {
    const props = { exercise: ex, side, params, onCancel: () => setStage('setup'), onDone: (o: CaptureOutput) => { setOut(o); setStage('wrapup'); } };
    return (
      <div>
        <PageTitle title={l(ex.name)} subtitle={`${t('Lado', 'Side')}: ${side === 'left' ? t('izquierdo', 'left') : t('derecho', 'right')} · ${ex.view === 'sagittal' ? t('vista lateral', 'side view') : t('vista frontal', 'front view')}`} />
        {effSource === 'camera' && <CameraCapture {...props} />}
        {effSource === 'video' && <VideoCapture {...props} />}
        {effSource === 'demo' && <DemoCapture {...props} />}
      </div>
    );
  }

  if (stage === 'wrapup') {
    const m = out?.result.metrics;
    return (
      <div className="mx-auto max-w-2xl">
        <PageTitle title={t('¿Cómo te sentiste?', 'How did it feel?')} subtitle={t('Registro opcional y autorreportado. Ayuda a dar contexto a las métricas.', 'Optional self-report. It gives context to the metrics.')} />
        <Card className="grid gap-5">
          {m && <p className="text-sm text-muted" data-testid="wrapup-summary">{ex.mode === 'hold' ? `${t('Tiempo medido', 'Measured time')}: ${((m.hold?.durationMs ?? 0) / 1000).toFixed(1)} s` : `${m.repsTotal} ${t('repeticiones registradas', 'repetitions registered')} (${m.repsComplete} ${t('completas', 'complete')})`}</p>}
          <Scale label={t('Dolor durante el ejercicio', 'Pain during the exercise')} value={pain.during} onChange={(v) => setPain({ ...pain, during: v })} lowLabel={t('sin dolor', 'no pain')} highLabel={t('máximo', 'worst')} />
          <Scale label={t('Dolor después del ejercicio', 'Pain after the exercise')} value={pain.after} onChange={(v) => setPain({ ...pain, after: v })} lowLabel={t('sin dolor', 'no pain')} highLabel={t('máximo', 'worst')} />
          <Scale label={t('Sensación de estabilidad del tobillo', 'Perceived ankle stability')} value={pain.stability} onChange={(v) => setPain({ ...pain, stability: v })} lowLabel={t('muy inestable', 'very unstable')} highLabel={t('muy estable', 'very stable')} />
          <Scale label={t('Fatiga', 'Fatigue')} value={pain.fatigue} onChange={(v) => setPain({ ...pain, fatigue: v })} lowLabel={t('ninguna', 'none')} highLabel={t('máxima', 'maximal')} />
          <Field label={t('Observaciones personales', 'Personal notes')}><textarea className={inputCls} rows={3} value={pain.notes} onChange={(e) => setPain({ ...pain, notes: e.target.value })} /></Field>
          {((pain.during ?? 0) >= 7 || (pain.after ?? 0) >= 7) && <Notice tone="danger" title={t('Dolor alto', 'High pain')}>{t('Detén el ejercicio y consulta a tu fisioterapeuta o médico antes de continuar.', 'Stop the exercise and consult your physiotherapist or physician before continuing.')}</Notice>}
          <div className="flex gap-2"><Button onClick={save} disabled={saving} data-testid="save-session"><Save size={16} aria-hidden />{t('Guardar y ver resultados', 'Save and view results')}</Button><Button variant="ghost" onClick={() => nav('/exercises')}>{t('Descartar', 'Discard')}</Button></div>
        </Card>
      </div>
    );
  }

  const sources: { k: SourceKind; icon: typeof Camera; label: string; hint: string }[] = [
    { k: 'camera', icon: Camera, label: t('Cámara en vivo', 'Live camera'), hint: t('Retroalimentación en tiempo real', 'Real-time feedback') },
    { k: 'video', icon: FileVideo, label: t('Video grabado', 'Recorded video'), hint: t('Análisis cuadro por cuadro', 'Frame-by-frame analysis') },
    { k: 'demo', icon: PlayCircle, label: t('Demostración', 'Demo'), hint: t('Datos sintéticos, sin cámara', 'Synthetic data, no camera') },
    { k: 'manual', icon: ClipboardPen, label: t('Registro manual', 'Manual log'), hint: t('Sin medición automática', 'No automatic measurement') },
  ];
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={l(ex.name)} subtitle={l(ex.goal)} actions={<Link className="text-sm font-semibold underline" to={`/exercises/${ex.id}`}>{t('Ver ficha del ejercicio', 'Exercise details')}</Link>} />
      <div className="grid gap-4">
        {ex.status !== 'engine_tested_synthetic' && (
          <Notice tone="warn" title={ex.status === 'manual_only' ? t('Solo registro manual', 'Manual logging only') : t('Medición experimental', 'Experimental measurement')}>{l(ex.limitations)}</Notice>
        )}
        <Card>
          <h2 className="font-semibold">1 · {t('Origen de los datos', 'Data source')}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label={t('Origen de los datos', 'Data source')}>
            {sources.map((s) => {
              const disabled = manualOnly && (s.k === 'camera' || s.k === 'video');
              const active = effSource === s.k;
              return (
                <button key={s.k} type="button" role="radio" aria-checked={active} disabled={disabled} onClick={() => setSource(s.k)} data-testid={`source-${s.k}`}
                  className={`rounded-xl border p-3 text-left disabled:opacity-40 ${active ? 'border-transparent bg-navy-900 text-white dark:bg-teal-400 dark:text-navy-950' : 'border-line hover:bg-surface2'}`}>
                  <s.icon size={18} aria-hidden /><div className="mt-1 text-sm font-semibold">{s.label}</div><div className={`text-xs ${active ? 'opacity-80' : 'text-muted'}`}>{s.hint}</div>
                </button>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold">2 · {t('Lado y cámara', 'Side and camera')}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-2" role="radiogroup" aria-label={t('Lado corporal', 'Body side')}>
            {(['left', 'right'] as Side[]).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={side === s} onClick={() => setSide(s)} className={`min-h-11 rounded-xl border px-4 text-sm font-semibold ${side === s ? 'border-transparent bg-navy-900 text-white dark:bg-teal-400 dark:text-navy-950' : 'border-line hover:bg-surface2'}`}>
                {s === 'left' ? t('Izquierdo', 'Left') : t('Derecho', 'Right')}
              </button>
            ))}
            <Badge tone="blue">{ex.view === 'sagittal' ? t('Cámara de lado (vista lateral)', 'Camera side-on (sagittal view)') : t('Cámara de frente (vista frontal)', 'Camera in front (frontal view)')}</Badge>
          </div>
          {effSource !== 'manual' && effSource !== 'demo' && (
            <ul className="mt-3 list-inside list-disc text-sm text-muted">
              <li>{l(ex.startPosition)}</li>
              <li>{t('Apoya el dispositivo en una superficie fija y nivelada; que no se mueva durante la serie.', 'Rest the device on a fixed, level surface; it must not move during the set.')}</li>
              <li>{t('Deben verse completos: ', 'Fully visible: ')}{ex.requiredLandmarks.map((j) => ({ shoulder: t('hombro', 'shoulder'), hip: t('cadera', 'hip'), knee: t('rodilla', 'knee'), ankle: t('tobillo', 'ankle'), heel: t('talón', 'heel'), toe: t('punta del pie', 'toes') }[j])).join(', ')}.</li>
              <li>{t('Quédate quieto/a 2 segundos en la posición inicial: se usa como referencia (calibración).', 'Stay still for 2 seconds in the start position: it is used as the reference (calibration).')}</li>
              <li>{t('Ropa ajustada o pierna descubierta y pie descalzo o con calzado contrastado mejoran la detección.', 'Fitted clothing or a bare leg and a bare foot or contrasting footwear improve detection.')}</li>
            </ul>
          )}
          {effSource !== 'manual' && ex.synth && <details className="mt-4" open={effSource === 'camera'}><summary className="cursor-pointer text-sm font-semibold">{t('Ver cómo es el movimiento', 'See what the movement looks like')}</summary><div className="mt-3"><ExerciseAnimation exercise={ex} side={side} /></div></details>}
          {effSource === 'camera' && prefs.countdownS > 0 && <p className="mt-3 text-sm" data-testid="countdown-note">{t(`Al iniciar verás una cuenta regresiva de ${prefs.countdownS} s para colocarte; la medición empieza al terminar. Puedes cambiarla en Ajustes.`, `When you start you will see a ${prefs.countdownS} s countdown to get in position; measuring begins when it ends. You can change it in Settings.`)}</p>}
        </Card>

        {effSource === 'manual' ? (
          <Card>
            <h2 className="font-semibold">3 · {t('Registro manual', 'Manual log')}</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label={t('Repeticiones', 'Repetitions')}><input type="number" min={0} max={500} className={inputCls} value={manual.reps} onChange={(e) => setManual({ ...manual, reps: Math.max(0, Number(e.target.value)) })} /></Field>
              <Field label={t('Series', 'Sets')}><input type="number" min={1} max={50} className={inputCls} value={manual.sets} onChange={(e) => setManual({ ...manual, sets: Math.max(1, Number(e.target.value)) })} /></Field>
            </div>
            <p className="mt-2 text-xs text-muted">{t('Los registros manuales cuentan para la adherencia, pero no generan métricas de movimiento.', 'Manual logs count toward adherence but produce no movement metrics.')}</p>
          </Card>
        ) : (
          <Card>
            <h2 className="font-semibold">3 · {t('Objetivos indicados por tu profesional (opcional)', 'Goals set by your professional (optional)')}</h2>
            <p className="mt-1 text-sm text-muted">{t('Déjalos vacíos si no te los indicaron: la app solo describirá lo observado, sin evaluar contra metas.', 'Leave them empty if none were given: the app will only describe what it observes, without judging against goals.')}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {ex.mode === 'reps' && <>
                <Field label={t('Repeticiones', 'Repetitions')}><input inputMode="numeric" className={inputCls} value={params.targetReps ?? ''} onChange={(e) => setParams({ ...params, targetReps: num(e.target.value) })} /></Field>
                <Field label={`${t('Rango', 'Range')} (${u})`}><input inputMode="decimal" className={inputCls} value={params.targetRom ?? ''} onChange={(e) => setParams({ ...params, targetRom: num(e.target.value) })} /></Field>
                <Field label={t('Tempo por rep. (s)', 'Tempo per rep (s)')}><input inputMode="decimal" className={inputCls} value={params.targetTempoMs ? params.targetTempoMs / 1000 : ''} onChange={(e) => { const v = num(e.target.value); setParams({ ...params, targetTempoMs: v ? v * 1000 : null }); }} /></Field>
              </>}
              {ex.mode === 'hold' && <Field label={t('Tiempo (s)', 'Time (s)')}><input inputMode="decimal" className={inputCls} value={params.targetHoldMs ? params.targetHoldMs / 1000 : ''} onChange={(e) => { const v = num(e.target.value); setParams({ ...params, targetHoldMs: v ? v * 1000 : null }); }} /></Field>}
            </div>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-medium">{t('Umbrales de detección (avanzado)', 'Detection thresholds (advanced)')}</summary>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {ex.mode === 'reps' ? <>
                  <Field label={`${t('Inicio', 'Start')} (${u})`}><input type="number" step="0.5" min={0.5} className={inputCls} value={params.startThreshold} onChange={(e) => setParams({ ...params, startThreshold: Math.max(0.5, Number(e.target.value)) })} /></Field>
                  <Field label={`${t('Mínimo completo', 'Minimum complete')} (${u})`}><input type="number" step="0.5" min={1} className={inputCls} value={params.minAmplitude} onChange={(e) => setParams({ ...params, minAmplitude: Math.max(1, Number(e.target.value)) })} /></Field>
                  <Field label={`${t('Histéresis', 'Hysteresis')} (${u})`}><input type="number" step="0.5" min={0.5} className={inputCls} value={params.hysteresis} onChange={(e) => setParams({ ...params, hysteresis: Math.max(0.5, Number(e.target.value)) })} /></Field>
                </> : <Field label={t('Umbral de pérdida (% extremidad)', 'Loss threshold (% leg)')}><input type="number" step="1" min={2} className={inputCls} value={params.swayLossThreshold} onChange={(e) => setParams({ ...params, swayLossThreshold: Math.max(2, Number(e.target.value)) })} /></Field>}
              </div>
              <p className="mt-1 text-xs text-muted">{t('Valores de ingeniería por defecto, no clínicos. Cámbialos solo con criterio profesional.', 'Engineering defaults, not clinical values. Change them only with professional judgement.')}</p>
            </details>
          </Card>
        )}

        <Card>
          <h2 className="font-semibold">4 · {t('Antes de empezar', 'Before you start')}</h2>
          <div className="mt-3"><Scale label={t('Dolor ahora (antes del ejercicio)', 'Pain now (before the exercise)')} value={pain.before} onChange={(v) => setPain({ ...pain, before: v })} lowLabel={t('sin dolor', 'no pain')} highLabel={t('máximo', 'worst')} /></div>
          <div className="mt-3"><Notice tone="warn" title={t('Seguridad', 'Safety')}>{l(ex.warnings)}</Notice></div>
        </Card>

        {needsPlan && (
          <Notice tone="warn" title={t('Este ejercicio no está en tu plan', 'This exercise is not in your plan')}>
            {t('ReMotion AI solo registra ejercicios que un profesional de salud te haya indicado. Agrégalo a tu plan si es tu caso, o prueba la demostración.', 'ReMotion AI only logs exercises that a health professional has indicated for you. Add it to your plan if that is the case, or try the demo.')}{' '}
            <Link className="font-semibold underline" to={`/plan?add=${ex.id}`}>{t('Ir a mi plan', 'Go to my plan')}</Link>
          </Notice>
        )}
        <div className="flex flex-wrap gap-2">
          {effSource === 'manual'
            ? <Button onClick={() => setStage('wrapup')} disabled={needsPlan} data-testid="start-session">{t('Continuar', 'Continue')}</Button>
            : <Button onClick={() => setStage('capture')} disabled={needsPlan} data-testid="start-session">{effSource === 'demo' ? t('Iniciar demostración', 'Start demo') : effSource === 'video' ? t('Elegir video', 'Choose video') : t('Activar cámara e iniciar', 'Enable camera and start')}</Button>}
          <Button variant="ghost" onClick={() => nav(-1)}>{t('Volver', 'Back')}</Button>
        </div>
      </div>
    </div>
  );
}
