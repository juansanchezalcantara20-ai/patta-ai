import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Download, FileJson, Film, Printer, Trash2 } from 'lucide-react';
import type { Session } from '@/types';
import { exerciseById } from '@/data/exercises';
import { deleteSession, deleteVideo, getSession, getVideo, saveSession } from '@/services/db';
import { download, repsCsv, sessionsJson } from '@/services/export';
import { exportAnnotatedVideo, pickRecorderMime } from '@/services/videoExport';
import { usePrefs } from '@/i18n';
import { Button, Card, Empty, Field, inputCls, LinkButton, Notice, PageTitle } from '@/components/ui';
import { ReplayPlayer } from '@/components/ReplayPlayer';
import { SignalChart } from '@/components/SignalChart';
import { GradeBadge, MetricGrid, Observations, QualityCard, RepTable, ScoreCard, SourceBadge, unitOf } from '@/features/SessionParts';

export default function ResultsPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t, l, prefs } = usePrefs();
  const [s, setS] = useState<Session | null | undefined>(undefined);
  const [video, setVideo] = useState<Blob | null>(null);
  const [time, setTime] = useState(0);
  const [note, setNote] = useState('');
  const [exp, setExp] = useState<{ p: number; msg?: string } | null>(null);
  const [opts, setOpts] = useState({ vertical: true, blurFace: true, removePersonal: true });
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    void (async () => {
      const x = await getSession(id ?? '');
      setS(x ?? null);
      setNote(x?.therapistNote ?? '');
      if (x?.hasVideo) setVideo((await getVideo(x.id)) ?? null);
    })();
    return () => abort.current?.abort();
  }, [id]);
  const onTime = useCallback((v: number) => setTime(v), []);

  if (s === undefined) return <p role="status">{t('Cargando…', 'Loading…')}</p>;
  if (!s) return <Empty title={t('Sesión no encontrada', 'Session not found')}><LinkButton to="/dashboard" variant="secondary">{t('Ir al historial', 'Go to history')}</LinkButton></Empty>;
  const ex = exerciseById(s.exerciseId)!;
  const u = unitOf(ex);
  const stamp = s.createdAt.slice(0, 16).replace(/[:T]/g, '-');

  const doVideo = async () => {
    abort.current = new AbortController();
    setExp({ p: 0 });
    try {
      const r = await exportAnnotatedVideo(s, video, { vertical: opts.vertical, blurFace: opts.blurFace, lang: prefs.lang }, (p) => setExp({ p }), abort.current.signal);
      download(`remotion-${s.exerciseId}-${stamp}.${r.extension}`, r.blob);
      setExp({ p: 1, msg: `${t('Video exportado como', 'Video exported as')} .${r.extension} (${(r.blob.size / 1e6).toFixed(1)} MB)` });
    } catch (e) {
      const m = (e as Error).message;
      setExp(m === 'aborted' ? null : { p: 0, msg: m === 'recorder_unsupported' ? t('Este navegador no permite grabar video desde un lienzo.', 'This browser cannot record video from a canvas.') : t('No se pudo exportar el video.', 'The video could not be exported.') });
    }
  };
  const mime = pickRecorderMime();

  return (
    <div>
      <PageTitle title={l(ex.name)}
        subtitle={`${new Date(s.createdAt).toLocaleString()} · ${t('lado', 'side')} ${s.side === 'left' ? t('izquierdo', 'left') : t('derecho', 'right')} · ${t('serie', 'set')} ${s.setNumber}`}
        actions={<><LinkButton to={`/session/${ex.id}?mode=${s.source}`} variant="secondary">{t('Repetir', 'Repeat')}</LinkButton><LinkButton to="/dashboard">{t('Ver progreso', 'View progress')}</LinkButton></>} />
      <div className="mb-4 flex flex-wrap gap-2"><SourceBadge s={s} /><GradeBadge s={s} /></div>
      {s.synthetic && <div className="mb-4"><Notice tone="warn" title={t('Sesión de demostración', 'Demo session')}>{t('Estas métricas provienen de una figura sintética, no de una persona ni del modelo de pose. No se mezclan con tus sesiones reales en las tendencias.', 'These metrics come from a synthetic figure, not from a person or the pose model. They are never mixed with your real sessions in trends.')}</Notice></div>}

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="grid content-start gap-4 lg:col-span-3">
          <Card><h2 className="mb-3 font-semibold">{t('Resumen', 'Summary')}</h2><MetricGrid s={s} ex={ex} /></Card>
          {s.series && (
            <Card>
              <h2 className="font-semibold">{t('Señal medida en el tiempo', 'Measured signal over time')}</h2>
              <p className="mb-2 text-xs text-muted">{ex.primary ? `${t('Cambio respecto a la posición calibrada', 'Change from the calibrated posture')} (${u}). ` : ''}{t('Línea fina: dato original. Línea gruesa: filtrado. Franjas: repeticiones (! incompleta, ✕ no evaluada). Toca el gráfico para ir a ese instante.', 'Thin line: raw. Thick line: filtered. Bands: repetitions (! incomplete, ✕ not evaluated). Tap the chart to jump to that instant.')}</p>
              <SignalChart session={s} unit={u} cursor={time} onSeek={onTime} />
            </Card>
          )}
          {s.reps.length > 0 && <Card><h2 className="mb-2 font-semibold">{t('Comparación entre repeticiones', 'Repetition comparison')}</h2><RepTable s={s} ex={ex} onPick={onTime} /></Card>}
          <Card><h2 className="mb-3 font-semibold">{t('Observaciones', 'Observations')}</h2><Observations s={s} /></Card>
        </div>
        <div className="grid content-start gap-4 lg:col-span-2">
          {s.poseTrack && <Card><h2 className="mb-3 font-semibold">{t('Reproductor sincronizado', 'Synchronised player')}</h2><ReplayPlayer session={s} video={video} time={time} onTime={onTime} /></Card>}
          <Card><h2 className="mb-2 font-semibold">Movement Quality Score</h2><ScoreCard s={s} /></Card>
          <Card><h2 className="mb-2 font-semibold">{t('Calidad de la captura', 'Capture quality')}</h2><p className="mb-2 text-xs text-muted">{t('Se informa por separado de la calidad de ejecución.', 'Reported separately from execution quality.')}</p><QualityCard s={s} /></Card>
          <Card>
            <h2 className="mb-2 font-semibold">{t('Autorreporte', 'Self-report')}</h2>
            <dl className="grid grid-cols-3 gap-2 text-sm tabular">
              {([['before', t('Dolor antes', 'Pain before')], ['during', t('Dolor durante', 'Pain during')], ['after', t('Dolor después', 'Pain after')], ['stability', t('Estabilidad', 'Stability')], ['fatigue', t('Fatiga', 'Fatigue')]] as const).map(([k, label]) => (
                <div key={k}><dt className="text-xs text-muted">{label}</dt><dd>{s.pain[k] ?? '–'}{s.pain[k] !== null ? '/10' : ''}</dd></div>
              ))}
            </dl>
            {s.pain.notes && <p className="mt-2 text-sm">{s.pain.notes}</p>}
          </Card>
          <Card>
            <Field label={t('Observaciones del fisioterapeuta', 'Physiotherapist notes')} hint={t('(se guardan solo en este dispositivo)', '(stored only on this device)')}>
              <textarea className={inputCls} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <Button variant="secondary" className="mt-2" onClick={async () => { const n = { ...s, therapistNote: note }; await saveSession(n); setS(n); }} disabled={note === s.therapistNote}>{t('Guardar nota', 'Save note')}</Button>
          </Card>
          <Card className="no-print">
            <h2 className="mb-2 font-semibold">{t('Exportar y compartir', 'Export and share')}</h2>
            <label className="mb-3 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 w-4" checked={opts.removePersonal} onChange={(e) => setOpts({ ...opts, removePersonal: e.target.checked })} /><span>{t('Quitar notas personales y datos de pose de los archivos compartidos', 'Remove personal notes and pose data from shared files')}</span></label>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => download(`remotion-reps-${stamp}.csv`, repsCsv([s]), 'text/csv')} data-testid="export-csv"><Download size={16} aria-hidden />CSV</Button>
              <Button variant="secondary" onClick={() => download(`remotion-session-${stamp}.json`, sessionsJson([s], { includeSeries: true, includePose: true, removePersonal: opts.removePersonal }), 'application/json')} data-testid="export-json"><FileJson size={16} aria-hidden />JSON</Button>
              <LinkButton variant="secondary" to={`/report/${s.id}${opts.removePersonal ? '?anon=1' : ''}`}><Printer size={16} aria-hidden />{t('Informe / PDF', 'Report / PDF')}</LinkButton>
            </div>
            {s.poseTrack && (
              <div className="mt-4 border-t border-line pt-3">
                <h3 className="text-sm font-semibold">{t('Video anotado', 'Annotated video')}</h3>
                <div className="mt-2 grid gap-1.5 text-sm">
                  <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={opts.vertical} onChange={(e) => setOpts({ ...opts, vertical: e.target.checked })} />{t('Formato vertical 1080 × 1920', 'Vertical 1080 × 1920 format')}</label>
                  <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={opts.blurFace} onChange={(e) => setOpts({ ...opts, blurFace: e.target.checked })} disabled={!video} />{t('Difuminar el rostro', 'Blur the face')}{!video && <span className="text-xs text-muted">({t('sin video: solo esqueleto', 'no video: skeleton only')})</span>}</label>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Button variant="secondary" onClick={doVideo} disabled={!mime || (exp !== null && exp.p < 1 && !exp.msg)} data-testid="export-video"><Film size={16} aria-hidden />{t('Generar video', 'Generate video')} {mime ? `(.${mime.extension})` : ''}</Button>
                  {exp && exp.p < 1 && !exp.msg && <Button variant="ghost" onClick={() => abort.current?.abort()}>{t('Cancelar', 'Cancel')}</Button>}
                </div>
                {exp && !exp.msg && <progress className="mt-2 h-2 w-full" value={exp.p} max={1} aria-label={t('Progreso de exportación', 'Export progress')} />}
                {exp?.msg && <p className="mt-2 text-sm" role="status" data-testid="export-video-status">{exp.msg}</p>}
                <p className="mt-2 text-xs text-muted">{t('Se genera en tu dispositivo en tiempo real. El formato depende del navegador (MP4 si lo admite; si no, WebM). Tú decides si lo compartes.', 'Generated on your device in real time. The format depends on the browser (MP4 when supported; otherwise WebM). Sharing it is your decision.')}</p>
              </div>
            )}
          </Card>
          <Card className="no-print">
            <h2 className="mb-2 font-semibold">{t('Datos de esta sesión', 'This session\'s data')}</h2>
            <div className="flex flex-wrap gap-2">
              {video && <Button variant="secondary" onClick={async () => { await deleteVideo(s.id); const n = { ...s, hasVideo: false }; await saveSession(n); setS(n); setVideo(null); }}>{t('Eliminar solo el video', 'Delete video only')}</Button>}
              <Button variant="danger" onClick={async () => { if (window.confirm(t('¿Eliminar esta sesión de forma permanente?', 'Permanently delete this session?'))) { await deleteSession(s.id); nav('/dashboard'); } }} data-testid="delete-session"><Trash2 size={16} aria-hidden />{t('Eliminar sesión', 'Delete session')}</Button>
            </div>
          </Card>
        </div>
      </div>
      <p className="mt-6 text-xs text-muted">{l(ex.limitations)} <Link className="underline" to="/science">{t('Limitaciones y fundamentos', 'Limitations and foundations')}</Link></p>
    </div>
  );
}
