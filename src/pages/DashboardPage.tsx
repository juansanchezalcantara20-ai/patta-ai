import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, FileJson, Printer, Upload } from 'lucide-react';
import type { ExercisePlan, Session, Side } from '@/types';
import { EXERCISES, exerciseById } from '@/data/exercises';
import { getPlan, importSessions, listSessions } from '@/services/db';
import { adherence, bilateral, trend } from '@/engine/analytics/analytics';
import { download, repsCsv, sessionsCsv, sessionsJson } from '@/services/export';
import { usePrefs } from '@/i18n';
import { Badge, Button, Card, Empty, Field, inputCls, LinkButton, Notice, PageTitle, Stat } from '@/components/ui';
import { chartTheme } from '@/components/SignalChart';
import { fmt, GradeBadge, MetricGrid, SourceBadge, unitOf } from '@/features/SessionParts';

type Grade = 'all' | 'good' | 'fair_plus';

export default function DashboardPage() {
  const { t, l, dark } = usePrefs();
  const c = chartTheme(dark);
  const [all, setAll] = useState<Session[] | null>(null);
  const [plan, setPlan] = useState<ExercisePlan | null>(null);
  const [exId, setExId] = useState('');
  const [side, setSide] = useState<Side | 'both'>('both');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [grade, setGrade] = useState<Grade>('all');
  const [demo, setDemo] = useState(false);
  const [msg, setMsg] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const reload = () => { void listSessions().then(setAll); void getPlan().then(setPlan); };
  useEffect(reload, []);

  const hasReal = !!all?.some((s) => !s.synthetic);
  const showDemo = demo || (!!all?.length && !hasReal);
  const pool = useMemo(() => (all ?? []).filter((s) => (showDemo ? true : !s.synthetic)), [all, showDemo]);
  const filtered = useMemo(() => pool.filter((s) =>
    (!exId || s.exerciseId === exId) && (side === 'both' || s.side === side) &&
    (!from || s.createdAt.slice(0, 10) >= from) && (!to || s.createdAt.slice(0, 10) <= to) &&
    (grade === 'all' || (s.quality && (grade === 'good' ? s.quality.grade === 'good' : s.quality.grade !== 'poor')))), [pool, exId, side, from, to, grade]);
  const exIds = useMemo(() => [...new Set(pool.map((s) => s.exerciseId))], [pool]);
  const focusEx = exId || (filtered.length ? filtered[filtered.length - 1].exerciseId : '');
  const focusSide = side !== 'both' ? side : filtered.filter((s) => s.exerciseId === focusEx).slice(-1)[0]?.side;
  const series = useMemo(() => trend(filtered.filter((s) => s.exerciseId === focusEx && s.side === focusSide)), [filtered, focusEx, focusSide]);
  const ex = exerciseById(focusEx);
  const u = unitOf(ex);
  const ad = useMemo(() => adherence(all ?? [], plan), [all, plan]);
  const last = filtered[filtered.length - 1];
  const prev = last ? [...filtered].reverse().find((s) => s.id !== last.id && s.exerciseId === last.exerciseId && s.side === last.side && s.synthetic === last.synthetic && s.metricsVersion === last.metricsVersion && s.quality?.grade !== 'poor' && s.source !== 'manual') : undefined;
  const bi = focusEx ? bilateral(filtered, focusEx) : null;
  const stamp = new Date().toISOString().slice(0, 10);

  if (all === null) return <p role="status">{t('Cargando…', 'Loading…')}</p>;
  if (!all.length) return (
    <div>
      <PageTitle title={t('Progreso', 'Progress')} />
      <Empty title={t('Aún no hay sesiones', 'No sessions yet')}>
        <p>{t('Registra tu primera sesión o prueba la demostración para ver cómo se construye el historial.', 'Log your first session or try the demo to see how the history builds up.')}</p>
        <div className="mt-4 flex justify-center gap-2"><LinkButton to="/exercises">{t('Elegir ejercicio', 'Choose exercise')}</LinkButton><LinkButton to="/session/dorsiflexion?mode=demo" variant="secondary">{t('Probar demo', 'Try demo')}</LinkButton></div>
        <div className="mt-3"><Button variant="ghost" onClick={() => file.current?.click()}><Upload size={16} aria-hidden />{t('Importar sesiones (JSON)', 'Import sessions (JSON)')}</Button></div>
        <ImportInput r={file} onDone={(m) => { setMsg(m); reload(); }} />
        {msg && <p className="mt-2 text-sm" role="status">{msg}</p>}
      </Empty>
    </div>
  );

  const tip = { contentStyle: { background: c.tipBg, border: `1px solid ${c.grid}`, borderRadius: 8, color: c.ink, fontSize: 12 } };
  const axis = { tick: { fill: c.axis, fontSize: 11 }, stroke: c.axis };
  const Chart = ({ title, hint, lines, unit }: { title: string; hint?: string; lines: { key: string; name: string; color: string; dash?: string }[]; unit?: string }) => {
    const has = series.some((p) => lines.some((ln) => (p as unknown as Record<string, number | null>)[ln.key] !== null));
    return (
      <Card>
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <p className="text-xs text-muted">{hint}</p>}
        {has ? (
          <div className="mt-2 h-48" role="img" aria-label={title}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
                <CartesianGrid stroke={c.grid} strokeDasharray="3 3" /><XAxis dataKey="label" {...axis} /><YAxis {...axis} />
                <Tooltip {...tip} formatter={(v, n) => [`${Number(v).toFixed(1)}${unit ? ' ' + unit : ''}`, n]} />
                {lines.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
                {lines.map((ln) => <Line key={ln.key} dataKey={ln.key} name={ln.name} stroke={ln.color} strokeDasharray={ln.dash} strokeWidth={2.2} dot={{ r: 3.5 }} connectNulls={false} isAnimationActive={false} />)}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : <p className="mt-3 text-sm text-muted">{t('Sin datos comparables para este filtro.', 'No comparable data for this filter.')}</p>}
      </Card>
    );
  };

  return (
    <div>
      <PageTitle title={t('Progreso', 'Progress')} subtitle={t('Historial privado en este dispositivo. Las tendencias solo comparan sesiones equivalentes.', 'Private history on this device. Trends only compare equivalent sessions.')}
        actions={<><LinkButton to="/compare" variant="secondary">{t('Comparar sesiones', 'Compare sessions')}</LinkButton><LinkButton to="/report/history" variant="secondary"><Printer size={16} aria-hidden />{t('Resumen histórico', 'History report')}</LinkButton></>} />
      {!hasReal && <div className="mb-4"><Notice tone="warn">{t('Solo hay sesiones de demostración (datos sintéticos). Se muestran para ilustrar el tablero.', 'Only demo sessions (synthetic data) exist. They are shown to illustrate the dashboard.')}</Notice></div>}

      <Card className="no-print mb-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          <Field label={t('Ejercicio', 'Exercise')}><select className={inputCls} value={exId} onChange={(e) => setExId(e.target.value)} data-testid="filter-exercise"><option value="">{t('Todos', 'All')}</option>{exIds.map((id) => <option key={id} value={id}>{l(exerciseById(id)!.name)}</option>)}</select></Field>
          <Field label={t('Lado', 'Side')}><select className={inputCls} value={side} onChange={(e) => setSide(e.target.value as Side | 'both')}><option value="both">{t('Ambos', 'Both')}</option><option value="left">{t('Izquierdo', 'Left')}</option><option value="right">{t('Derecho', 'Right')}</option></select></Field>
          <Field label={t('Desde', 'From')}><input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label={t('Hasta', 'To')}><input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <Field label={t('Calidad de captura', 'Capture quality')}><select className={inputCls} value={grade} onChange={(e) => setGrade(e.target.value as Grade)}><option value="all">{t('Todas', 'All')}</option><option value="fair_plus">{t('Aceptable o mejor', 'Fair or better')}</option><option value="good">{t('Solo buena', 'Good only')}</option></select></Field>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={showDemo} disabled={!hasReal} onChange={(e) => setDemo(e.target.checked)} />{t('Incluir demo', 'Include demo')}</label>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="font-semibold">{t('Última sesión', 'Latest session')}</h2>{last && <><SourceBadge s={last} /><GradeBadge s={last} /></>}</div>
          {last ? (
            <>
              <p className="mb-3 text-sm text-muted"><Link className="font-semibold text-ink underline" to={`/results/${last.id}`}>{l(exerciseById(last.exerciseId)!.name)}</Link> · {new Date(last.createdAt).toLocaleString()} · {last.side === 'left' ? t('izquierdo', 'left') : t('derecho', 'right')}</p>
              <MetricGrid s={last} ex={exerciseById(last.exerciseId)!} />
              {prev && last.metrics.amplitudeMean !== null && prev.metrics.amplitudeMean !== null && (
                <p className="mt-3 text-sm" data-testid="vs-previous">{t('Respecto a la sesión comparable anterior', 'Versus the previous comparable session')} ({new Date(prev.createdAt).toLocaleDateString()}): {t('amplitud media', 'mean amplitude')} <strong className="tabular">{last.metrics.amplitudeMean - prev.metrics.amplitudeMean >= 0 ? '+' : ''}{fmt(last.metrics.amplitudeMean - prev.metrics.amplitudeMean)} {unitOf(exerciseById(last.exerciseId))}</strong>. <span className="text-muted">{t('Un cambio en un indicador visual no demuestra por sí solo una mejoría clínica.', 'A change in a visual indicator does not by itself demonstrate clinical improvement.')}</span></p>
              )}
            </>
          ) : <p className="text-sm text-muted">{t('Ninguna sesión coincide con los filtros.', 'No session matches the filters.')}</p>}
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">{t('Adherencia', 'Adherence')}</h2>
          <div className="grid grid-cols-2 gap-2">
            <Stat label={t('Sesiones registradas', 'Sessions logged')} value={ad.sessions} />
            <Stat label={t('Días con práctica', 'Days practised')} value={ad.activeDays} />
            <Stat label={t('Últimos 7 días', 'Last 7 days')} value={ad.last7} />
            <Stat label={t('Ejercicios distintos', 'Distinct exercises')} value={ad.exercises} />
          </div>
          <div className="mt-3 h-28" role="img" aria-label={t('Sesiones por semana', 'Sessions per week')}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ad.weeks} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}><CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} /><XAxis dataKey="week" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...tip} /><Bar dataKey="sessions" name={t('Sesiones', 'Sessions')} fill={c.a} radius={[4, 4, 0, 0]} isAnimationActive={false} /></BarChart>
            </ResponsiveContainer>
          </div>
          {ad.plan.length > 0 && (
            <ul className="mt-3 grid gap-1 text-sm">
              {ad.plan.map((p) => <li key={p.exerciseId} className="flex justify-between gap-2"><span>{l(exerciseById(p.exerciseId)?.name ?? { es: p.exerciseId, en: p.exerciseId })}</span><span className="tabular text-muted">{p.done}{p.target ? `/${p.target}` : ''} {t('días esta semana', 'days this week')}</span></li>)}
            </ul>
          )}
          <p className="mt-2 text-xs text-muted">{t('No incluye sesiones de demostración.', 'Demo sessions are excluded.')}</p>
        </Card>
      </div>

      <h2 className="mb-2 mt-6 text-lg font-bold">{t('Tendencias', 'Trends')}{ex && <span className="ml-2 text-sm font-medium text-muted">{l(ex.name)} · {focusSide === 'left' ? t('izquierdo', 'left') : t('derecho', 'right')}</span>}</h2>
      {series.some((p) => !p.comparable) && <p className="mb-2 text-xs text-muted">{t('Algunas sesiones no se grafican por no ser comparables (versión de métricas distinta, captura deficiente, registro manual o datos sintéticos).', 'Some sessions are not plotted because they are not comparable (different metrics version, poor capture, manual log or synthetic data).')}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {ex?.mode === 'hold'
          ? <Chart title={t('Intervalo estable más largo', 'Longest stable interval')} unit="s" lines={[{ key: 'hold', name: t('Tiempo', 'Time'), color: c.a }]} />
          : <Chart title={t('Amplitud media estimada', 'Mean estimated amplitude')} hint={t('Cambio respecto a la posición calibrada', 'Change from the calibrated posture')} unit={u} lines={[{ key: 'rom', name: t('Amplitud', 'Amplitude'), color: c.a }]} />}
        <Chart title={t('Tempo medio por repetición', 'Mean tempo per repetition')} unit="s" lines={[{ key: 'tempo', name: 'Tempo', color: c.b }]} />
        <Chart title={t('Variabilidad del recorrido', 'Excursion variability')} hint={t('Menor = más consistente', 'Lower = more consistent')} unit="%" lines={[{ key: 'romCv', name: 'CV', color: c.c }]} />
        <Chart title={t('Dolor autorreportado (0–10)', 'Self-reported pain (0–10)')} lines={[{ key: 'painBefore', name: t('Antes', 'Before'), color: c.b, dash: '2 3' }, { key: 'painDuring', name: t('Durante', 'During'), color: c.d }, { key: 'painAfter', name: t('Después', 'After'), color: c.c, dash: '6 3' }]} />
        <Chart title={t('Cobertura de medición', 'Measurement coverage')} hint={t('Fotogramas válidos por sesión', 'Valid frames per session')} unit="%" lines={[{ key: 'coverage', name: t('Cobertura', 'Coverage'), color: c.axis }]} />
        <Chart title="Movement Quality Score" hint={t('Experimental · cumplimiento de objetivos configurados', 'Experimental · compliance with configured goals')} lines={[{ key: 'score', name: 'MQS', color: c.a }]} />
      </div>

      {bi && ex && (
        <Card className="mt-4">
          <h2 className="font-semibold">{t('Comparación bilateral (descriptiva)', 'Bilateral comparison (descriptive)')}</h2>
          <p className="mb-2 text-xs text-muted">{t('Última captura comparable de cada lado. Diferencias de cámara y postura pueden explicar parte de la asimetría.', 'Latest comparable capture of each side. Camera and posture differences may explain part of the asymmetry.')}</p>
          <table className="w-full text-sm tabular"><thead><tr className="text-left text-xs text-muted"><th className="py-1 font-medium">{t('Métrica', 'Metric')}</th><th className="font-medium">{t('Izquierdo', 'Left')}</th><th className="font-medium">{t('Derecho', 'Right')}</th></tr></thead>
            <tbody>
              <tr className="border-t border-line"><td className="py-1">{t('Fecha', 'Date')}</td><td>{new Date(bi.left.createdAt).toLocaleDateString()}</td><td>{new Date(bi.right.createdAt).toLocaleDateString()}</td></tr>
              <tr className="border-t border-line"><td className="py-1">{t('Amplitud media', 'Mean amplitude')} ({u})</td><td>{fmt(bi.left.metrics.amplitudeMean)}</td><td>{fmt(bi.right.metrics.amplitudeMean)}</td></tr>
              <tr className="border-t border-line"><td className="py-1">{t('Tempo medio (s)', 'Mean tempo (s)')}</td><td>{fmt(bi.left.metrics.tempoMeanMs ? bi.left.metrics.tempoMeanMs / 1000 : null)}</td><td>{fmt(bi.right.metrics.tempoMeanMs ? bi.right.metrics.tempoMeanMs / 1000 : null)}</td></tr>
              <tr className="border-t border-line"><td className="py-1">{t('Repeticiones', 'Repetitions')}</td><td>{bi.left.metrics.repsTotal}</td><td>{bi.right.metrics.repsTotal}</td></tr>
            </tbody></table>
        </Card>
      )}

      <Card className="mt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{t('Historial de sesiones', 'Session history')} <span className="text-sm font-normal text-muted">({filtered.length})</span></h2>
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => download(`remotion-sessions-${stamp}.csv`, sessionsCsv(filtered), 'text/csv')} data-testid="export-history-csv"><Download size={16} aria-hidden />{t('Resumen CSV', 'Summary CSV')}</Button>
            <Button variant="secondary" onClick={() => download(`remotion-reps-${stamp}.csv`, repsCsv(filtered), 'text/csv')}><Download size={16} aria-hidden />{t('Repeticiones CSV', 'Repetitions CSV')}</Button>
            <Button variant="secondary" onClick={() => download(`remotion-backup-${stamp}.json`, sessionsJson(filtered, { includeSeries: true, includePose: true, removePersonal: false }), 'application/json')}><FileJson size={16} aria-hidden />JSON</Button>
            <Button variant="secondary" onClick={() => file.current?.click()}><Upload size={16} aria-hidden />{t('Importar', 'Import')}</Button>
            <ImportInput r={file} onDone={(m) => { setMsg(m); reload(); }} />
          </div>
        </div>
        {msg && <p className="mb-2 text-sm" role="status">{msg}</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm tabular">
            <thead><tr className="text-left text-xs text-muted"><th className="py-1 font-medium">{t('Fecha', 'Date')}</th><th className="font-medium">{t('Ejercicio', 'Exercise')}</th><th className="font-medium">{t('Lado', 'Side')}</th><th className="font-medium">{t('Reps', 'Reps')}</th><th className="font-medium">{t('Amplitud', 'Amplitude')}</th><th className="font-medium">{t('Origen', 'Source')}</th><th className="font-medium">{t('Captura', 'Capture')}</th></tr></thead>
            <tbody>
              {[...filtered].reverse().map((s) => {
                const e = exerciseById(s.exerciseId);
                return (
                  <tr key={s.id} className="border-t border-line">
                    <td className="py-1.5"><Link className="font-semibold underline" to={`/results/${s.id}`}>{new Date(s.createdAt).toLocaleDateString()} {new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Link></td>
                    <td>{e ? l(e.name) : s.exerciseId}</td><td>{s.side === 'left' ? t('Izq.', 'L') : t('Der.', 'R')}</td>
                    <td>{s.manual?.reps ?? (e?.mode === 'hold' ? `${fmt((s.metrics.hold?.durationMs ?? 0) / 1000)} s` : s.metrics.repsTotal)}</td>
                    <td>{fmt(s.metrics.amplitudeMean)} {s.metrics.amplitudeMean !== null ? unitOf(e) : ''}</td>
                    <td><SourceBadge s={s} /></td><td>{s.quality ? <GradeBadge s={s} /> : <Badge>–</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">{EXERCISES.length} {t('ejercicios en el catálogo; el historial solo existe en este navegador hasta que lo exportes.', 'exercises in the catalogue; the history exists only in this browser until you export it.')}</p>
      </Card>
    </div>
  );
}

function ImportInput({ r, onDone }: { r: React.RefObject<HTMLInputElement | null>; onDone: (msg: string) => void }) {
  const { t } = usePrefs();
  return (
    <input ref={r} type="file" accept="application/json,.json" className="sr-only" data-testid="import-input" aria-label={t('Importar sesiones', 'Import sessions')} onChange={async (e) => {
      const f = e.target.files?.[0]; e.target.value = '';
      if (!f) return;
      try { const res = await importSessions(JSON.parse(await f.text())); onDone(`${res.imported} ${t('sesiones importadas', 'sessions imported')}${res.skipped ? `, ${res.skipped} ${t('omitidas (formato o versión incompatible)', 'skipped (incompatible format or version)')}` : ''}.`); }
      catch { onDone(t('El archivo no es una exportación válida de ReMotion AI.', 'The file is not a valid ReMotion AI export.')); }
    }} />
  );
}
