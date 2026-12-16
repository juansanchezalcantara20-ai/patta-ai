import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import type { Session } from '@/types';
import { exerciseById } from '@/data/exercises';
import { getSession, listSessions } from '@/services/db';
import { usePrefs } from '@/i18n';
import { Button, Disclaimer } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { SignalChart } from '@/components/SignalChart';
import { fmt, MetricGrid, Observations, QualityCard, RepTable, ScoreCard, unitOf } from '@/features/SessionParts';

/** Print-optimised report (browser "Save as PDF"). No server-side rendering involved. */
export default function ReportPage() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const anon = sp.get('anon') === '1';
  const { t, l } = usePrefs();
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const history = id === 'history';
  useEffect(() => { void (history ? listSessions().then((x) => setSessions(x.filter((s) => !s.synthetic))) : getSession(id ?? '').then((s) => setSessions(s ? [s] : []))); }, [id, history]);
  if (!sessions) return <p role="status">{t('Cargando…', 'Loading…')}</p>;
  const head = (
    <header className="mb-6 flex items-start justify-between gap-4 border-b border-line pb-4">
      <div><Logo /><h1 className="mt-2 text-2xl font-bold">{history ? t('Resumen histórico de sesiones', 'Session history summary') : t('Informe de sesión para tu fisioterapeuta', 'Session report for your physiotherapist')}</h1><p className="text-sm text-muted">{t('Generado el', 'Generated on')} {new Date().toLocaleString()}</p></div>
      <div className="no-print flex gap-2"><Link to={history ? '/dashboard' : `/results/${id}`} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line px-3 text-sm font-semibold"><ArrowLeft size={16} aria-hidden />{t('Volver', 'Back')}</Link><Button onClick={() => window.print()} data-testid="print"><Printer size={16} aria-hidden />{t('Imprimir / Guardar PDF', 'Print / Save PDF')}</Button></div>
    </header>
  );
  const foot = (
    <footer className="mt-8 border-t border-line pt-4 text-xs text-muted">
      <Disclaimer compact />
      <p className="mt-1">{t('Las mediciones son estimaciones 2D en el plano de la imagen a partir de un modelo de pose monocular; informan cambios respecto a una posición calibrada, no rangos articulares clínicos. La interpretación corresponde a un profesional de salud.', 'Measurements are 2D image-plane estimates from a monocular pose model; they report changes from a calibrated posture, not clinical joint ranges. Interpretation belongs to a health professional.')}</p>
    </footer>
  );
  if (history) {
    return (
      <div>{head}
        {sessions.length === 0 ? <p>{t('No hay sesiones reales registradas.', 'No real sessions recorded.')}</p> : (
          <table className="w-full text-sm tabular">
            <thead><tr className="text-left text-xs text-muted"><th className="py-1">{t('Fecha', 'Date')}</th><th>{t('Ejercicio', 'Exercise')}</th><th>{t('Lado', 'Side')}</th><th>{t('Reps', 'Reps')}</th><th>{t('Amplitud', 'Amplitude')}</th><th>{t('Tempo', 'Tempo')}</th><th>{t('Dolor a/d/d', 'Pain b/d/a')}</th><th>{t('Captura', 'Capture')}</th></tr></thead>
            <tbody>{sessions.map((s) => { const e = exerciseById(s.exerciseId); return (
              <tr key={s.id} className="border-t border-line"><td className="py-1">{new Date(s.createdAt).toLocaleDateString()}</td><td>{e ? l(e.name) : s.exerciseId}</td><td>{s.side === 'left' ? t('Izq.', 'L') : t('Der.', 'R')}</td><td>{s.manual?.reps ?? s.metrics.repsTotal}{s.source === 'manual' ? '*' : ''}</td><td>{fmt(s.metrics.amplitudeMean)} {s.metrics.amplitudeMean !== null ? unitOf(e) : ''}</td><td>{s.metrics.tempoMeanMs ? `${fmt(s.metrics.tempoMeanMs / 1000)} s` : '–'}</td><td>{s.pain.before ?? '–'}/{s.pain.during ?? '–'}/{s.pain.after ?? '–'}</td><td>{s.quality?.grade ?? '–'}</td></tr>); })}</tbody>
          </table>
        )}
        <p className="mt-2 text-xs text-muted">* {t('registro manual, sin medición automática', 'manual log, no automatic measurement')}</p>
        {foot}
      </div>
    );
  }
  const s = sessions[0];
  if (!s) return <p>{t('Sesión no encontrada.', 'Session not found.')}</p>;
  const ex = exerciseById(s.exerciseId)!;
  return (
    <div>{head}
      <section className="mb-5 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
        <div><div className="text-xs text-muted">{t('Ejercicio', 'Exercise')}</div><div className="font-semibold">{l(ex.name)}</div></div>
        <div><div className="text-xs text-muted">{t('Fecha', 'Date')}</div><div>{new Date(s.createdAt).toLocaleString()}</div></div>
        <div><div className="text-xs text-muted">{t('Lado · vista', 'Side · view')}</div><div>{s.side === 'left' ? t('Izquierdo', 'Left') : t('Derecho', 'Right')} · {s.view}</div></div>
        <div><div className="text-xs text-muted">{t('Origen', 'Source')}</div><div>{s.synthetic ? t('DEMO (datos sintéticos)', 'DEMO (synthetic data)') : s.source}</div></div>
      </section>
      <h2 className="mb-2 font-semibold">{t('Métricas', 'Metrics')}</h2><MetricGrid s={s} ex={ex} />
      {s.series && <><h2 className="mb-2 mt-5 font-semibold">{t('Señal en el tiempo', 'Signal over time')} ({unitOf(ex)})</h2><SignalChart session={s} unit={unitOf(ex)} height={200} /></>}
      <h2 className="mb-2 mt-5 font-semibold">{t('Repeticiones', 'Repetitions')}</h2><RepTable s={s} ex={ex} />
      <h2 className="mb-2 mt-5 font-semibold print-break">{t('Observaciones (basadas en reglas)', 'Observations (rule-based)')}</h2><Observations s={s} />
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <div><h2 className="mb-2 font-semibold">Movement Quality Score</h2><ScoreCard s={s} /></div>
        <div><h2 className="mb-2 font-semibold">{t('Calidad de captura', 'Capture quality')}</h2><QualityCard s={s} /></div>
      </div>
      <h2 className="mb-2 mt-5 font-semibold">{t('Autorreporte', 'Self-report')}</h2>
      <p className="text-sm tabular">{t('Dolor antes/durante/después', 'Pain before/during/after')}: {s.pain.before ?? '–'} / {s.pain.during ?? '–'} / {s.pain.after ?? '–'} · {t('Estabilidad', 'Stability')}: {s.pain.stability ?? '–'} · {t('Fatiga', 'Fatigue')}: {s.pain.fatigue ?? '–'}</p>
      {!anon && s.pain.notes && <p className="mt-1 text-sm">{t('Notas', 'Notes')}: {s.pain.notes}</p>}
      {!anon && s.therapistNote && <p className="mt-1 text-sm">{t('Nota del fisioterapeuta', 'Physiotherapist note')}: {s.therapistNote}</p>}
      {anon && <p className="mt-1 text-xs text-muted">{t('Notas personales omitidas a petición del usuario.', 'Personal notes omitted at the user\'s request.')}</p>}
      <h2 className="mb-1 mt-5 font-semibold">{t('Limitaciones de esta medición', 'Limitations of this measurement')}</h2><p className="text-sm">{l(ex.limitations)}</p>
      {foot}
    </div>
  );
}
