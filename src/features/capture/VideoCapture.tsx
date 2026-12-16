import { useEffect, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { SessionAnalyzer, type LiveSnapshot } from '@/engine/session/analyzer';
import { MediaPipePoseProvider } from '@/engine/pose/mediapipe';
import { drawPose } from '@/utils/drawPose';
import { usePrefs } from '@/i18n';
import { Button, Notice } from '@/components/ui';
import { Hud, type CaptureProps } from './common';

const ANALYSIS_FPS = 30;
const MAX_SECONDS = 300;

const seekTo = (v: HTMLVideoElement, t: number) => new Promise<void>((res, rej) => {
  const timer = setTimeout(() => { cleanup(); rej(new Error('seek_timeout')); }, 8000);
  const ok = () => { cleanup(); res(); };
  const err = () => { cleanup(); rej(new Error('decode_error')); };
  const cleanup = () => { clearTimeout(timer); v.removeEventListener('seeked', ok); v.removeEventListener('error', err); };
  v.addEventListener('seeked', ok); v.addEventListener('error', err);
  v.currentTime = t;
});

/**
 * Recorded-video analysis. Frames are sampled by seeking to real media
 * timestamps (duration and tempo are preserved regardless of the file's frame
 * rate). The browser applies rotation metadata and HDR→SDR tone mapping when
 * decoding; files the browser cannot decode are reported, never guessed.
 */
export function VideoCapture({ exercise, side, params, onDone, onCancel }: CaptureProps) {
  const { t, prefs } = usePrefs();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [keep, setKeep] = useState(prefs.keepVideos);
  const [state, setState] = useState<'pick' | 'loading' | 'processing' | 'error'>('pick');
  const [error, setError] = useState<[string, string] | null>(null);
  const [progress, setProgress] = useState(0);
  const [snap, setSnap] = useState<LiveSnapshot | null>(null);
  const [info, setInfo] = useState('');
  const cancelled = useRef(false);
  const keepRef = useRef(keep);
  keepRef.current = keep;

  useEffect(() => {
    if (!file) return;
    cancelled.current = false;
    const url = URL.createObjectURL(file);
    let provider: MediaPipePoseProvider | null = null;
    const fail = (es: string, en: string) => { setError([es, en]); setState('error'); };
    (async () => {
      setState('loading');
      const v = video.current!;
      v.src = url;
      try {
        await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error('unsupported')); });
      } catch { fail('Este navegador no puede decodificar el video (formato o códec no compatible, p. ej. algunos HEVC/HDR de iPhone en navegadores sin soporte). Prueba exportarlo como "Más compatible" (H.264) o usa Safari.', 'This browser cannot decode the video (unsupported format or codec, e.g. some iPhone HEVC/HDR files on browsers without support). Try exporting as "Most compatible" (H.264) or use Safari.'); return; }
      const duration = v.duration;
      if (!Number.isFinite(duration) || duration <= 0 || !v.videoWidth) { fail('No se pudo leer la duración o el tamaño del video.', 'Could not read the video duration or size.'); return; }
      if (duration > MAX_SECONDS) { fail(`El video dura más de ${MAX_SECONDS / 60} minutos. Recórtalo a la serie que quieres analizar.`, `The video is longer than ${MAX_SECONDS / 60} minutes. Trim it to the set you want to analyse.`); return; }
      setInfo(`${v.videoWidth}×${v.videoHeight} · ${duration.toFixed(1)} s · ${v.videoWidth >= v.videoHeight ? t('horizontal', 'landscape') : t('vertical', 'portrait')}`);
      try { provider = await MediaPipePoseProvider.create(prefs.model); }
      catch { fail('No se pudo cargar el modelo de pose en este dispositivo.', 'The pose model could not be loaded on this device.'); return; }
      const an = new SessionAnalyzer({ exercise, side, params, filter: prefs.filter, minVisibility: prefs.minVisibility });
      const cv = canvas.current!; const ctx = cv.getContext('2d')!;
      cv.width = v.videoWidth; cv.height = v.videoHeight;
      setState('processing');
      const stepS = 1 / ANALYSIS_FPS;
      try {
        for (let ts = 0; ts < duration; ts += stepS) {
          if (cancelled.current) return;
          await seekTo(v, ts);
          let lms: ReturnType<MediaPipePoseProvider['detect']>;
          try { lms = provider.detect(v, ts * 1000); } catch { lms = null; }
          const s = an.push({ t: ts * 1000, landmarks: lms, width: v.videoWidth, height: v.videoHeight });
          ctx.drawImage(v, 0, 0, cv.width, cv.height);
          drawPose(ctx, lms, 0, 0, cv.width, cv.height, { side, minVisibility: prefs.minVisibility });
          if (Math.round(ts / stepS) % 4 === 0) { setSnap(s); setProgress(ts / duration); }
        }
      } catch { fail('El video dejó de decodificarse durante el análisis.', 'The video stopped decoding during analysis.'); return; }
      if (cancelled.current) return;
      onDone({ result: an.finalize(), model: provider.info, video: keepRef.current ? file : null });
    })();
    return () => { cancelled.current = true; URL.revokeObjectURL(url); provider?.close(); };
    // Processing starts once per selected file.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="mx-auto w-full max-w-md">
        <video ref={video} muted playsInline preload="auto" className="hidden" />
        <div className="overflow-hidden rounded-2xl bg-navy-950">
          <canvas ref={canvas} className={state === 'processing' ? 'mx-auto block h-auto max-h-[60vh] w-auto max-w-full' : 'hidden'} aria-label={t('Vista previa del análisis', 'Analysis preview')} />
          {state !== 'processing' && (
            <label className="flex min-h-64 cursor-pointer flex-col items-center justify-center gap-3 p-6 text-center text-white">
              <Upload size={28} aria-hidden />
              <span className="font-semibold">{state === 'loading' ? t('Preparando el video y el modelo…', 'Preparing video and model…') : t('Elegir un video del dispositivo', 'Choose a video from your device')}</span>
              <span className="text-xs text-slate-300">{t('MP4, MOV o WebM · máx. 5 min · vertical u horizontal', 'MP4, MOV or WebM · max 5 min · portrait or landscape')}</span>
              <input type="file" accept="video/*" className="sr-only" data-testid="video-input" disabled={state === 'loading'} onChange={(e) => { const f = e.target.files?.[0]; if (f) { setError(null); setFile(f); } }} />
            </label>
          )}
        </div>
        {state === 'processing' && (
          <div className="mt-2">
            <progress value={progress} max={1} className="h-2 w-full" aria-label={t('Progreso del análisis', 'Analysis progress')} />
            <p className="tabular text-xs text-muted" role="status">{Math.round(progress * 100)}% · {info}</p>
          </div>
        )}
      </div>
      <div className="grid content-start gap-3">
        {state === 'error' && error && <Notice tone="danger" title={t('No se pudo analizar el video', 'The video could not be analysed')}>{t(error[0], error[1])}</Notice>}
        {state === 'processing' ? <Hud snap={snap} exercise={exercise} params={params} /> : (
          <Notice tone="info" title={t('Para un buen análisis', 'For a good analysis')}>
            {t('Cámara fija, una sola persona, pierna y pie completos en el encuadre, buena luz y los primeros 2 segundos en la posición inicial sin moverse (calibración).', 'Fixed camera, a single person, the full leg and foot in frame, good light, and the first 2 seconds still in the start position (calibration).')}
          </Notice>
        )}
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1 h-4 w-4" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
          <span>{t('Conservar este video en este dispositivo para revisarlo junto a las métricas (opcional; nunca se sube).', 'Keep this video on this device to review it with the metrics (optional; never uploaded).')}</span>
        </label>
        <div><Button variant="secondary" onClick={() => { cancelled.current = true; onCancel(); }}><X size={16} aria-hidden />{t('Cancelar', 'Cancel')}</Button></div>
      </div>
    </div>
  );
}
