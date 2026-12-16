import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Session } from '@/types';
import { exerciseById } from '@/data/exercises';
import { getVideo, listSessions } from '@/services/db';
import { comparable } from '@/engine/analytics/analytics';
import { usePrefs } from '@/i18n';
import { Card, Empty, Field, inputCls, LinkButton, Notice, PageTitle } from '@/components/ui';
import { ReplayPlayer } from '@/components/ReplayPlayer';
import { chartTheme } from '@/components/SignalChart';
import { fmt, GradeBadge, SourceBadge, unitOf } from '@/features/SessionParts';

const REASON: Record<string, [string, string]> = { exercise: ['ejercicios distintos', 'different exercises'], side: ['lados distintos', 'different sides'], metrics_version: ['versiones de métricas distintas', 'different metrics versions'], synthetic: ['una es sintética y la otra real', 'one is synthetic and the other real'], manual: ['una es registro manual', 'one is a manual log'], capture_quality: ['captura deficiente en alguna', 'poor capture in one of them'] };

function Pane({ s }: { s: Session }) {
  const [video, setVideo] = useState<Blob | null>(null);
  const [time, setTime] = useState(0);
  const onTime = useCallback((v: number) => setTime(v), []);
  useEffect(() => { setVideo(null); setTime(0); if (s.hasVideo) void getVideo(s.id).then((b) => setVideo(b ?? null)); }, [s]);
  return (
    <Card>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm"><strong>{new Date(s.createdAt).toLocaleString()}</strong><SourceBadge s={s} /><GradeBadge s={s} /></div>
      {s.poseTrack ? <ReplayPlayer session={s} video={video} time={time} onTime={onTime} compact /> : null}
    </Card>
  );
}

export default function ComparePage() {
  const { t, l, dark } = usePrefs();
  const c = chartTheme(dark);
  const [all, setAll] = useState<Session[] | null>(null);
  const [a, setA] = useState(''); const [b, setB] = useState('');
  useEffect(() => { void listSessions().then((x) => { const m = x.filter((s) => s.source !== 'manual'); setAll(m); if (m.length >= 2) { const lastS = m[m.length - 1]; const mate = [...m].reverse().find((s) => s.id !== lastS.id && comparable(s, lastS).ok) ?? m[m.length - 2]; setA(mate.id); setB(lastS.id); } }); }, []);
  const A = all?.find((s) => s.id === a), B = all?.find((s) => s.id === b);
  const cmp = A && B ? comparable(A, B) : null;
  const ex = B ? exerciseById(B.exerciseId) : undefined;
  const u = unitOf(ex);
  const reps = useMemo(() => {
    if (!A || !B) return [];
    const n = Math.max(A.reps.length, B.reps.length);
    return Array.from({ length: n }, (_, i) => ({ rep: i + 1, a: A.reps[i] && !A.reps[i].discarded ? A.reps[i].amplitude : null, b: B.reps[i] && !B.reps[i].discarded ? B.reps[i].amplitude : null }));
  }, [A, B]);
  if (all === null) return <p role="status">{t('Cargando…', 'Loading…')}</p>;
  if (all.length < 2) return <div><PageTitle title={t('Comparar sesiones', 'Compare sessions')} /><Empty title={t('Necesitas al menos dos sesiones medidas', 'You need at least two measured sessions')}><LinkButton to="/exercises">{t('Registrar una sesión', 'Log a session')}</LinkButton></Empty></div>;
  const opt = (s: Session) => `${new Date(s.createdAt).toLocaleString()} · ${l(exerciseById(s.exerciseId)!.name)} · ${s.side === 'left' ? t('izq.', 'L') : t('der.', 'R')}${s.synthetic ? ' · demo' : ''}`;
  const rows: [string, (s: Session) => number | null, number, string][] = [
    [t('Repeticiones', 'Repetitions'), (s) => s.metrics.repsTotal, 0, ''], [t('Completas', 'Complete'), (s) => s.metrics.repsComplete, 0, ''],
    [t('Amplitud media', 'Mean amplitude'), (s) => s.metrics.amplitudeMean, 1, u], [t('Recorrido máximo', 'Max excursion'), (s) => s.metrics.romMax, 1, u],
    [t('Tempo medio', 'Mean tempo'), (s) => (s.metrics.tempoMeanMs !== null ? s.metrics.tempoMeanMs / 1000 : null), 1, 's'],
    [t('Variabilidad del recorrido', 'Excursion variability'), (s) => (s.metrics.romCv !== null ? s.metrics.romCv * 100 : null), 0, '%'],
    [t('Reps con compensación', 'Reps with compensation'), (s) => (s.metrics.compensationRate !== null ? s.metrics.compensationRate * 100 : null), 0, '%'],
    [t('Tiempo estable (equilibrio)', 'Stable time (balance)'), (s) => (s.metrics.hold ? s.metrics.hold.longestStableMs / 1000 : null), 1, 's'],
    [t('Dolor durante', 'Pain during'), (s) => s.pain.during, 0, '/10'], [t('Cobertura', 'Coverage'), (s) => (s.quality ? s.quality.coverage * 100 : null), 0, '%'],
  ];
  return (
    <div>
      <PageTitle title={t('Comparar sesiones', 'Compare sessions')} subtitle={t('Dos sesiones lado a lado, con sus métricas y reproducción.', 'Two sessions side by side, with metrics and replay.')} />
      <Card className="mb-4 grid gap-3 sm:grid-cols-2">
        <Field label={t('Sesión A', 'Session A')}><select className={inputCls} value={a} onChange={(e) => setA(e.target.value)}>{all.map((s) => <option key={s.id} value={s.id}>{opt(s)}</option>)}</select></Field>
        <Field label={t('Sesión B', 'Session B')}><select className={inputCls} value={b} onChange={(e) => setB(e.target.value)}>{all.map((s) => <option key={s.id} value={s.id}>{opt(s)}</option>)}</select></Field>
      </Card>
      {A && B && cmp && (
        <>
          {!cmp.ok && <div className="mb-4"><Notice tone="warn" title={t('Estas sesiones no son directamente comparables', 'These sessions are not directly comparable')}>{t('Motivo: ', 'Reason: ')}{cmp.reasons.map((r) => t(...(REASON[r] ?? [r, r]))).join('; ')}. {t('Se muestran los valores, pero no las diferencias.', 'Values are shown, but differences are not.')}</Notice></div>}
          <div className="grid gap-4 md:grid-cols-2"><Pane s={A} /><Pane s={B} /></div>
          <Card className="mt-4">
            <h2 className="mb-2 font-semibold">{t('Métricas', 'Metrics')}</h2>
            <table className="w-full text-sm tabular" data-testid="compare-table">
              <thead><tr className="text-left text-xs text-muted"><th className="py-1 font-medium">{t('Métrica', 'Metric')}</th><th className="font-medium">A</th><th className="font-medium">B</th><th className="font-medium">B − A</th></tr></thead>
              <tbody>{rows.map(([label, get, d, unit]) => { const va = get(A), vb = get(B); if (va === null && vb === null) return null; return (
                <tr key={label} className="border-t border-line"><td className="py-1.5">{label}</td><td>{fmt(va, d)} {va !== null ? unit : ''}</td><td>{fmt(vb, d)} {vb !== null ? unit : ''}</td><td>{cmp.ok && va !== null && vb !== null ? `${vb - va >= 0 ? '+' : ''}${fmt(vb - va, d)} ${unit}` : '–'}</td></tr>); })}</tbody>
            </table>
            <p className="mt-2 text-xs text-muted">{t('Las diferencias son descriptivas: no indican por sí solas mejoría o empeoramiento clínico.', 'Differences are descriptive: by themselves they do not indicate clinical improvement or worsening.')}</p>
          </Card>
          {cmp.ok && reps.length > 0 && (
            <Card className="mt-4">
              <h2 className="font-semibold">{t('Amplitud por repetición', 'Amplitude per repetition')} ({u})</h2>
              <div className="mt-2 h-56" role="img" aria-label={t('Amplitud por repetición de ambas sesiones', 'Per-repetition amplitude of both sessions')}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reps} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}><CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} /><XAxis dataKey="rep" tick={{ fill: c.axis, fontSize: 11 }} stroke={c.axis} /><YAxis tick={{ fill: c.axis, fontSize: 11 }} stroke={c.axis} /><Tooltip contentStyle={{ background: c.tipBg, border: `1px solid ${c.grid}`, borderRadius: 8, color: c.ink, fontSize: 12 }} /><Legend wrapperStyle={{ fontSize: 11 }} /><Bar dataKey="a" name="A" fill={c.b} isAnimationActive={false} radius={[3, 3, 0, 0]} /><Bar dataKey="b" name="B" fill={c.a} isAnimationActive={false} radius={[3, 3, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
