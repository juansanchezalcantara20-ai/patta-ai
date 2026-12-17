import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, FlipHorizontal2, RefreshCcw, RotateCcw, Square, X } from 'lucide-react';
import { SessionAnalyzer, type LiveSnapshot } from '@/engine/session/analyzer';
import { MediaPipePoseProvider } from '@/engine/pose/mediapipe';
import { suggestSide } from '@/engine/pose/landmarks';
import { drawPose } from '@/utils/drawPose';
import { usePrefs } from '@/i18n';
import { Button, Notice } from '@/components/ui';
import { Hud, beep, type CaptureProps } from './common';

type Phase = 'starting' | 'denied' | 'no_camera' | 'unsupported' | 'model_error' | 'running';

export function CameraCapture({ exercise, side, params, onDone, onCancel }: CaptureProps) {
  const { t, prefs } = usePrefs();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('starting');
  const [step, setStep] = useState(t('Solicitando cámara…', 'Requesting camera…'));
  const [snap, setSnap] = useState<LiveSnapshot | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [mirror, setMirror] = useState(false);
  const [people, setPeople] = useState(0);
  const [sideHint, setSideHint] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [ar, setAr] = useState(0.75);
  const [count, setCount] = useState<number | null>(null);
  const ctl = useRef<{ an: SessionAnalyzer; provider: MediaPipePoseProvider; stream: MediaStream; rec: MediaRecorder | null; chunks: Blob[]; stop: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false, raf = 0;
    let wake: { release: () => Promise<void> } | null = null;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setPhase('unsupported'); return; }
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
      } catch (e) {
        const n = (e as DOMException).name;
        setPhase(n === 'NotAllowedError' || n === 'SecurityError' ? 'denied' : 'no_camera');
        return;
      }
      if (cancelled) { stream.getTracks().forEach((x) => x.stop()); return; }
      const v = video.current!;
      v.srcObject = stream;
      await v.play().catch(() => undefined);
      setStep(t('Cargando el modelo de pose (local)…', 'Loading the pose model (local)…'));
      let provider: MediaPipePoseProvider;
      try { provider = await MediaPipePoseProvider.create(prefs.model); }
      catch { stream.getTracks().forEach((x) => x.stop()); if (!cancelled) setPhase('model_error'); return; }
      if (cancelled) { stream.getTracks().forEach((x) => x.stop()); provider.close(); return; }
      const an = new SessionAnalyzer({ exercise, side, params, filter: prefs.filter, minVisibility: prefs.minVisibility });
      let rec: MediaRecorder | null = null; const chunks: Blob[] = [];
      if (prefs.keepVideos && typeof MediaRecorder !== 'undefined') {
        try { rec = new MediaRecorder(stream); rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); }; } catch { rec = null; }
      }
      ctl.current = { an, provider, stream, rec, chunks, stop: false };
      try { wake = await (navigator as unknown as { wakeLock?: { request: (k: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { wake = null; }
      setPhase('running');
      // Countdown: the pose is tracked and drawn, but nothing is measured or recorded until it ends.
      const cdMs = Math.max(0, prefs.countdownS) * 1000;
      const tReady = performance.now();
      let t0 = tReady, started = false, shown = -1;
      const begin = (at: number) => { started = true; t0 = at; setCount(null); try { rec?.start(1000); } catch { /* recording unavailable */ } if (prefs.sound && cdMs > 0) beep(1320, 260); };
      if (cdMs === 0) begin(tReady);
      let lastTime = -1, lastHud = 0, hintChecked = 0;
      const cv = canvas.current!; const ctx = cv.getContext('2d')!;
      const loop = () => {
        if (cancelled || ctl.current?.stop) return;
        if (v.readyState >= 2 && v.currentTime !== lastTime && v.videoWidth > 0) {
          lastTime = v.currentTime;
          const abs = performance.now();
          if (!started) {
            const left = cdMs - (abs - tReady);
            if (left <= 0) begin(abs);
            else { const c = Math.ceil(left / 1000); if (c !== shown) { shown = c; setCount(c); if (prefs.sound && c <= 3) beep(660, 120); } }
          }
          if (cv.width !== v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; }
          let lms: ReturnType<typeof provider.detect>;
          try { lms = provider.detect(v, abs - tReady); } catch { lms = null; }
          ctx.clearRect(0, 0, cv.width, cv.height);
          drawPose(ctx, lms, 0, 0, cv.width, cv.height, { side, minVisibility: prefs.minVisibility });
          if (!started) { raf = requestAnimationFrame(loop); return; }
          const now = abs - t0;
          const s = an.push({ t: now, landmarks: lms, width: v.videoWidth, height: v.videoHeight });
          if (s.newRep && prefs.sound) beep();
          if (now - lastHud > 100 || s.newRep) {
            setSnap(s); setPeople(provider.lastPersonCount); lastHud = now;
            if (lms && hintChecked < 20) { hintChecked++; const sg = suggestSide(lms); setSideHint(exercise.view === 'sagittal' && sg.side !== side && sg.margin > 0.25); }
          }
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    })();
    return () => {
      cancelled = true; cancelAnimationFrame(raf);
      void wake?.release().catch(() => undefined);
      const c = ctl.current;
      if (c) { c.stream.getTracks().forEach((x) => x.stop()); if (c.rec && c.rec.state !== 'inactive') c.rec.stop(); c.provider.close(); ctl.current = null; }
    };
    // Restart capture only when the camera or retry counter changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing, attempt]);

  const finish = useCallback(async () => {
    const c = ctl.current;
    if (!c) return;
    c.stop = true;
    let blob: Blob | null = null;
    if (c.rec && c.rec.state !== 'inactive') {
      await new Promise<void>((res) => { c.rec!.onstop = () => res(); c.rec!.stop(); });
      if (c.chunks.length) blob = new Blob(c.chunks, { type: c.rec.mimeType || 'video/webm' });
    }
    onDone({ result: c.an.finalize(), model: c.provider.info, video: blob });
  }, [onDone]);

  const problem: Record<Exclude<Phase, 'starting' | 'running'>, [string, string, string, string]> = {
    denied: ['Permiso de cámara denegado', 'Camera permission denied', 'Activa el permiso de cámara para este sitio en los ajustes del navegador y vuelve a intentarlo. También puedes analizar un video grabado o usar la demo.', 'Enable the camera permission for this site in your browser settings and retry. You can also analyse a recorded video or use the demo.'],
    no_camera: ['No se encontró una cámara disponible', 'No available camera found', 'Conecta una cámara o cierra otras apps que la estén usando.', 'Connect a camera or close other apps using it.'],
    unsupported: ['Navegador no compatible', 'Unsupported browser', 'Este navegador no permite acceso a la cámara (se requiere HTTPS y un navegador actual).', 'This browser does not allow camera access (HTTPS and a current browser are required).'],
    model_error: ['No se pudo cargar el modelo de pose', 'The pose model could not be loaded', 'Tu dispositivo o navegador no pudo iniciar el modelo (WebAssembly/WebGL). Prueba con otro navegador o con el modelo ligero en Ajustes.', 'Your device or browser could not start the model (WebAssembly/WebGL). Try another browser or the lite model in Settings.'],
  };

  if (phase !== 'starting' && phase !== 'running') {
    const p = problem[phase];
    return (
      <div className="grid gap-3" data-testid="camera-problem" data-phase={phase}>
        <Notice tone="danger" title={t(p[0], p[1])}>{t(p[2], p[3])}</Notice>
        <div className="flex gap-2"><Button onClick={() => { setPhase('starting'); setAttempt((a) => a + 1); }}><RefreshCcw size={16} aria-hidden />{t('Reintentar', 'Retry')}</Button><Button variant="secondary" onClick={onCancel}>{t('Volver', 'Back')}</Button></div>
      </div>
    );
  }
  const tf = mirror ? 'scaleX(-1)' : undefined;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="relative mx-auto w-full overflow-hidden rounded-2xl bg-navy-950" style={{ maxWidth: `min(28rem, calc(60vh * ${ar}))` }}>
        <video ref={video} muted playsInline onLoadedMetadata={(e) => setAr(e.currentTarget.videoWidth / Math.max(1, e.currentTarget.videoHeight))} className="block h-auto w-full" style={{ transform: tf }} />
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" style={{ transform: tf }} aria-label={t('Esqueleto detectado sobre la cámara', 'Detected skeleton over the camera')} />
        {phase === 'starting' && <div className="absolute inset-0 flex items-center justify-center bg-navy-950/80 p-4 text-center text-sm font-medium text-white" role="status"><Camera size={18} className="mr-2" aria-hidden />{step}</div>}
        {phase === 'running' && count !== null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-950/45 text-white" role="timer" aria-live="assertive" data-testid="countdown">
            <span className="text-8xl font-extrabold tabular-nums drop-shadow-lg">{count}</span>
            <span className="mt-2 rounded-full bg-navy-950/70 px-3 py-1 text-sm font-semibold">{t('Colócate en la posición inicial', 'Get into the start position')}</span>
          </div>
        )}
        {snap?.status === 'low_confidence' && (
          <div className="absolute inset-x-3 top-3 rounded-xl bg-red-700/95 p-3 text-sm font-semibold text-white" role="alert">
            {t('Evaluación en pausa: no es posible medir correctamente. Ajusta el encuadre o la luz.', 'Evaluation paused: cannot measure reliably. Adjust framing or lighting.')}
          </div>
        )}
      </div>
      <div className="grid content-start gap-3">
        <Hud snap={snap} exercise={exercise} params={params} />
        {people > 1 && <Notice tone="warn">{t('Se detecta más de una persona. Se sigue a la persona principal; para mejores mediciones deja a una sola en el encuadre.', 'More than one person detected. The main subject is tracked; for better measurements keep only one person in frame.')}</Notice>}
        {sideHint && <Notice tone="warn">{t('El lado contrario se ve mejor que el seleccionado. Verifica el lado o gira para que la pierna evaluada quede hacia la cámara.', 'The opposite side is seen better than the selected one. Check the side or turn so the tested leg faces the camera.')}</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button onClick={finish} disabled={phase !== 'running' || count !== null} data-testid="finish-capture"><Square size={16} aria-hidden />{t('Finalizar', 'Finish')}</Button>
          <Button variant="secondary" onClick={() => ctl.current?.an.recalibrate()} disabled={phase !== 'running' || count !== null}><RotateCcw size={16} aria-hidden />{t('Recalibrar', 'Recalibrate')}</Button>
          <Button variant="secondary" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}><RefreshCcw size={16} aria-hidden />{t('Cambiar cámara', 'Switch camera')}</Button>
          <Button variant="secondary" onClick={() => setMirror(!mirror)} aria-pressed={mirror}><FlipHorizontal2 size={16} aria-hidden />{t('Espejo', 'Mirror')}</Button>
          <Button variant="ghost" onClick={onCancel}><X size={16} aria-hidden />{t('Cancelar', 'Cancel')}</Button>
        </div>
        <p className="text-xs text-muted">{prefs.keepVideos ? t('Grabación local activada (Ajustes): el video se guardará solo en este dispositivo.', 'Local recording is on (Settings): the video will be stored only on this device.') : t('El video no se graba ni se envía: solo se calculan métricas en tu dispositivo.', 'Video is neither recorded nor sent: only metrics are computed on your device.')}</p>
      </div>
    </div>
  );
}
