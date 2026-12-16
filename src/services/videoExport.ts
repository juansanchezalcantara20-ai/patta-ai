import type { L10n, Session } from '@/types';
import { exerciseById } from '@/data/exercises';
import { unitLabel } from '@/engine/biomechanics/signals';
import { drawPose, unpack } from '@/utils/drawPose';
import { frameAt } from '@/components/ReplayPlayer';

export interface VideoExportOptions { vertical: boolean; blurFace: boolean; lang: 'es' | 'en' }
export interface VideoExportResult { blob: Blob; extension: 'mp4' | 'webm'; mime: string }

/** Picks a container the browser can REALLY record; the extension always matches. */
export function pickRecorderMime(): { mime: string; extension: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const c: [string, 'mp4' | 'webm'][] = [['video/mp4;codecs=avc1.42E01E', 'mp4'], ['video/mp4', 'mp4'], ['video/webm;codecs=vp9', 'webm'], ['video/webm;codecs=vp8', 'webm'], ['video/webm', 'webm']];
  for (const [mime, extension] of c) if (MediaRecorder.isTypeSupported(mime)) return { mime, extension };
  return null;
}

/**
 * Renders an annotated video in real time (canvas + MediaRecorder): source
 * video (if kept) or skeleton only, synchronised metrics, repetition markers,
 * signal chart with cursor, observations, summary card and limitations.
 */
export async function exportAnnotatedVideo(session: Session, video: Blob | null, o: VideoExportOptions, onProgress: (p: number) => void, signal?: AbortSignal): Promise<VideoExportResult> {
  const pick = pickRecorderMime();
  const track = session.poseTrack, series = session.series;
  if (!pick) throw new Error('recorder_unsupported');
  if (!track || !series || !track.t.length) throw new Error('no_pose_data');
  const ex = exerciseById(session.exerciseId)!;
  const L = (v: L10n) => v[o.lang];
  const T = (es: string, en: string) => (o.lang === 'en' ? en : es);
  const unit = ex.primary ? unitLabel(ex.primary.unit) : '';
  const srcW = track.width || 720, srcH = track.height || 1280;
  const W = o.vertical ? 1080 : Math.round((srcW / srcH) * 1080 / 2) * 2 + 0, H = o.vertical ? 1920 : 1080 + 420;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  const panelH = o.vertical ? 620 : 420, headH = o.vertical ? 130 : 0;
  const areaH = H - panelH - headH;
  const k = Math.min(W / srcW, areaH / srcH);
  const vw = srcW * k, vh = srcH * k, vx = (W - vw) / 2, vy = headH + (areaH - vh) / 2;
  const dur = track.t[track.t.length - 1];

  let vid: HTMLVideoElement | null = null, url: string | null = null;
  if (video) {
    url = URL.createObjectURL(video);
    vid = document.createElement('video'); vid.src = url; vid.muted = true; vid.playsInline = true;
    await new Promise<void>((res, rej) => { vid!.onloadeddata = () => res(); vid!.onerror = () => rej(new Error('video_decode')); });
  }
  const lo = Math.min(0, ...series.filtered.map((v) => v ?? 0)), hi = Math.max(1, ...series.filtered.map((v) => v ?? 0));

  const frame = (t: number, endCard: boolean) => {
    ctx.fillStyle = '#061224'; ctx.fillRect(0, 0, W, H);
    if (headH) {
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 44px sans-serif'; ctx.fillText('ReMotion AI', 40, 62);
      ctx.fillStyle = '#2dd4bf'; ctx.font = '600 32px sans-serif'; ctx.fillText(L(ex.name), 40, 108);
    }
    if (vid) ctx.drawImage(vid, vx, vy, vw, vh);
    else { const g = ctx.createLinearGradient(0, vy, 0, vy + vh); g.addColorStop(0, '#0b1e3a'); g.addColorStop(1, '#0a1830'); ctx.fillStyle = g; ctx.fillRect(vx, vy, vw, vh); }
    const lms = unpack(track.frames[frameAt(track.t, t)]);
    if (lms && vid && o.blurFace) drawPose(ctx, lms, vx, vy, vw, vh, { side: session.side, blurFace: true });
    else drawPose(ctx, lms, vx, vy, vw, vh, { side: session.side });
    if (session.synthetic) { ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 30px sans-serif'; ctx.fillText(T('DATOS SINTÉTICOS · DEMO', 'SYNTHETIC DATA · DEMO'), vx + 24, vy + 48); }
    // Panel
    const py = H - panelH;
    ctx.fillStyle = '#0c1d36'; ctx.fillRect(0, py, W, panelH);
    const i = frameAt(series.t, t);
    const done = session.reps.filter((r) => !r.discarded && r.endT <= t).length;
    const val = series.filtered[i];
    const stat = (x: number, label: string, value: string) => {
      ctx.fillStyle = '#a3b6cf'; ctx.font = '600 28px sans-serif'; ctx.fillText(label, x, py + 56);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 76px sans-serif'; ctx.fillText(value, x, py + 136);
    };
    if (ex.mode === 'hold') stat(40, T('Tiempo', 'Time'), `${(Math.max(0, t - (session.calibration?.t ?? 0)) / 1000).toFixed(1)} s`);
    else stat(40, T('Repeticiones', 'Reps'), `${done}/${session.metrics.repsTotal}`);
    stat(W * 0.38, T('Cambio', 'Change'), val === null || val === undefined ? '–' : `${val.toFixed(0)} ${unit}`);
    stat(W * 0.72, T('Confianza', 'Confidence'), `${Math.round((series.confidence[i] ?? 0) * 100)}%`);
    // Chart
    const cx0 = 40, cy0 = py + 170, cw = W - 80, ch = panelH - (o.vertical ? 330 : 250);
    ctx.strokeStyle = '#23406a'; ctx.lineWidth = 2; ctx.strokeRect(cx0, cy0, cw, ch);
    const X = (tt: number) => cx0 + (tt / dur) * cw, Y = (v: number) => cy0 + ch - ((v - lo) / (hi - lo)) * ch;
    for (const r of session.reps) { ctx.fillStyle = r.discarded ? 'rgba(148,163,184,0.25)' : r.complete ? 'rgba(45,212,191,0.22)' : 'rgba(251,191,36,0.25)'; ctx.fillRect(X(r.startT), cy0, X(r.endT) - X(r.startT), ch); }
    ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 4; ctx.beginPath();
    let pen = false;
    for (let j = 0; j < series.t.length; j++) { const v = series.filtered[j]; if (v === null) { pen = false; continue; } if (pen) ctx.lineTo(X(series.t[j]), Y(v)); else { ctx.moveTo(X(series.t[j]), Y(v)); pen = true; } }
    ctx.stroke();
    ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(Math.min(t, dur)), cy0); ctx.lineTo(X(Math.min(t, dur)), cy0 + ch); ctx.stroke();
    // Observation + limitations
    ctx.fillStyle = '#eaf2fb'; ctx.font = '500 26px sans-serif';
    const obs = session.observations.filter((x) => x.kind !== 'safety').slice(0, o.vertical ? 2 : 1);
    obs.forEach((ob, n) => wrap(ctx, `• ${L(ob.text)}`, 40, cy0 + ch + 44 + n * 62, W - 80, 30, 2));
    ctx.fillStyle = '#a3b6cf'; ctx.font = '500 22px sans-serif';
    wrap(ctx, T('Estimación 2D experimental · no es un dispositivo médico ni un diagnóstico · calidad de captura: ', 'Experimental 2D estimate · not a medical device or diagnosis · capture quality: ') + (session.quality?.grade ?? '–'), 40, H - 46, W - 80, 26, 2);
    if (endCard) {
      ctx.fillStyle = 'rgba(6,18,36,0.9)'; ctx.fillRect(vx, vy, vw, vh);
      ctx.fillStyle = '#2dd4bf'; ctx.font = 'bold 52px sans-serif'; ctx.fillText(T('Resumen de la sesión', 'Session summary'), vx + 48, vy + 120);
      ctx.fillStyle = '#ffffff'; ctx.font = '600 38px sans-serif';
      const m = session.metrics;
      const lines = ex.mode === 'hold'
        ? [`${T('Tiempo', 'Time')}: ${((m.hold?.durationMs ?? 0) / 1000).toFixed(1)} s`, `${T('Oscilación RMS', 'Sway RMS')}: ${m.hold?.swayRms ?? '–'} ${unit}`]
        : [`${T('Repeticiones', 'Repetitions')}: ${m.repsTotal} (${m.repsComplete} ${T('completas', 'complete')})`, `${T('Recorrido medio', 'Mean excursion')}: ${m.romMean?.toFixed(1) ?? '–'} ${unit}`, `${T('Tempo medio', 'Mean tempo')}: ${m.tempoMeanMs ? (m.tempoMeanMs / 1000).toFixed(1) + ' s' : '–'}`];
      lines.push(`${T('Cobertura', 'Coverage')}: ${Math.round((session.quality?.coverage ?? 0) * 100)}%`);
      lines.forEach((s, n) => ctx.fillText(s, vx + 48, vy + 210 + n * 64));
    }
  };

  const stream = cv.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: pick.mime, videoBitsPerSecond: 6_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>((res) => { rec.onstop = () => res(); });
  frame(0, false);
  rec.start(500);
  if (vid) await vid.play();
  const t0 = performance.now();
  await new Promise<void>((res, rej) => {
    const END_MS = 2500;
    const tick = () => {
      if (signal?.aborted) { rej(new Error('aborted')); return; }
      const t = vid && !vid.ended ? vid.currentTime * 1000 : performance.now() - t0;
      const el = performance.now() - t0;
      if (el >= dur + END_MS) { res(); return; }
      frame(Math.min(t, dur), el >= dur);
      onProgress(Math.min(1, el / (dur + END_MS)));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }).finally(() => { if (rec.state !== 'inactive') rec.stop(); vid?.pause(); });
  await stopped;
  if (url) URL.revokeObjectURL(url);
  stream.getTracks().forEach((x) => x.stop());
  return { blob: new Blob(chunks, { type: pick.mime.split(';')[0] }), extension: pick.extension, mime: pick.mime };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines: number) {
  const words = text.split(' '); let line = '', n = 0;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(n === maxLines - 1 ? line.trimEnd() + '…' : line, x, y + n * lh);
      if (++n >= maxLines) return;
      line = '';
    }
    line += w + ' ';
  }
  ctx.fillText(line, x, y + n * lh);
}
