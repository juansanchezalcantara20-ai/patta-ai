import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { listSessions, wipeAll } from '@/services/db';
import { download, sessionsJson } from '@/services/export';
import { DEFAULT_PREFS, usePrefs } from '@/i18n';
import { DEFAULT_WEIGHTS } from '@/engine/scoring/mqs';
import { Button, Card, Field, inputCls, Notice, PageTitle } from '@/components/ui';

export default function SettingsPage() {
  const { t, prefs, setPrefs } = usePrefs();
  const [usage, setUsage] = useState<string>('–');
  const [count, setCount] = useState(0);
  const [done, setDone] = useState('');
  useEffect(() => {
    void listSessions().then((s) => setCount(s.length));
    void navigator.storage?.estimate?.().then((e) => setUsage(`${((e.usage ?? 0) / 1e6).toFixed(1)} MB`)).catch(() => undefined);
  }, [done]);
  const check = (label: string, checked: boolean, on: (v: boolean) => void, hint?: string) => (
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 w-4" checked={checked} onChange={(e) => on(e.target.checked)} /><span><span className="font-medium">{label}</span>{hint && <span className="block text-xs text-muted">{hint}</span>}</span></label>
  );
  const W = prefs.scoreWeights;
  const wNames: Record<string, [string, string]> = { completion: ['Repeticiones completas', 'Complete repetitions'], range: ['Rango vs. objetivo', 'Range vs. goal'], tempo: ['Tempo vs. objetivo', 'Tempo vs. goal'], consistency: ['Consistencia', 'Consistency'], control: ['Sin compensaciones', 'No compensations'] };
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={t('Ajustes y privacidad', 'Settings and privacy')} />
      <div className="grid gap-4">
        <Card>
          <h2 className="mb-3 font-semibold">{t('Preferencias', 'Preferences')}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={t('Idioma', 'Language')}><select className={inputCls} value={prefs.lang} onChange={(e) => setPrefs({ lang: e.target.value as 'es' | 'en' })}><option value="es">Español</option><option value="en">English</option></select></Field>
            <Field label={t('Tema', 'Theme')}><select className={inputCls} value={prefs.theme} onChange={(e) => setPrefs({ theme: e.target.value as 'light' | 'dark' | 'system' })}><option value="system">{t('Sistema', 'System')}</option><option value="light">{t('Claro', 'Light')}</option><option value="dark">{t('Oscuro', 'Dark')}</option></select></Field>
            <Field label={t('Lado por defecto', 'Default side')}><select className={inputCls} value={prefs.defaultSide} onChange={(e) => setPrefs({ defaultSide: e.target.value as 'left' | 'right' })}><option value="right">{t('Derecho', 'Right')}</option><option value="left">{t('Izquierdo', 'Left')}</option></select></Field>
          </div>
          <div className="mt-3">{check(t('Sonido en la cuenta regresiva y al completar una repetición', 'Sound on the countdown and when a repetition completes'), prefs.sound, (v) => setPrefs({ sound: v }))}</div>
          <div className="mt-3 max-w-xs"><Field label={t('Cuenta regresiva antes de medir (cámara)', 'Countdown before measuring (camera)')} hint={t('tiempo para colocarte frente a la cámara', 'time to get in front of the camera')}><select className={inputCls} value={prefs.countdownS} onChange={(e) => setPrefs({ countdownS: Number(e.target.value) })} data-testid="countdown-select">{[0, 3, 5, 10, 15].map((n) => <option key={n} value={n}>{n === 0 ? t('Sin cuenta regresiva', 'No countdown') : `${n} s`}</option>)}</select></Field></div>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">{t('Visión computacional', 'Computer vision')}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('Modelo de pose', 'Pose model')} hint={t('(local)', '(local)')}><select className={inputCls} value={prefs.model} onChange={(e) => setPrefs({ model: e.target.value as 'lite' | 'full' })}><option value="full">Full · 9.4 MB · {t('más preciso', 'more accurate')}</option><option value="lite">Lite · 5.8 MB · {t('más rápido', 'faster')}</option></select></Field>
            <Field label={t('Visibilidad mínima de landmarks', 'Minimum landmark visibility')} hint={`${prefs.minVisibility.toFixed(2)}`}><input type="range" min={0.3} max={0.9} step={0.05} value={prefs.minVisibility} onChange={(e) => setPrefs({ minVisibility: Number(e.target.value) })} className="w-full" /></Field>
            <Field label={t('Filtro temporal', 'Temporal filter')}><select className={inputCls} value={prefs.filter.type} onChange={(e) => setPrefs({ filter: { ...prefs.filter, type: e.target.value as 'one_euro' | 'ema' | 'none' } })}><option value="one_euro">One Euro ({t('recomendado', 'recommended')})</option><option value="ema">EMA</option><option value="none">{t('Sin filtro', 'No filter')}</option></select></Field>
            <Field label={t('Suavizado (frecuencia de corte mínima, Hz)', 'Smoothing (minimum cut-off, Hz)')} hint={prefs.filter.minCutoff.toFixed(1)}><input type="range" min={0.5} max={5} step={0.1} value={prefs.filter.minCutoff} disabled={prefs.filter.type === 'none'} onChange={(e) => setPrefs({ filter: { ...prefs.filter, minCutoff: Number(e.target.value) } })} className="w-full" /></Field>
          </div>
          <p className="mt-2 text-xs text-muted">{t('Menor corte = señal más suave pero con más retraso y picos algo atenuados. Los datos originales siempre se conservan junto a los filtrados.', 'Lower cut-off = smoother signal but more lag and slightly attenuated peaks. Raw data are always kept alongside filtered data.')}</p>
        </Card>
        <Card>
          <h2 className="mb-1 font-semibold">Movement Quality Score · {t('pesos', 'weights')}</h2>
          <p className="mb-3 text-xs text-muted">{t('Pesos experimentales, sin validación clínica. Ajústalos con tu profesional si usan el puntaje.', 'Experimental weights, not clinically validated. Adjust them with your professional if you use the score.')}</p>
          <div className="grid gap-3 sm:grid-cols-5">
            {Object.keys(wNames).map((k) => <Field key={k} label={t(...wNames[k])}><input type="number" min={0} max={100} className={inputCls} value={W[k] ?? 0} onChange={(e) => setPrefs({ scoreWeights: { ...W, [k]: Math.max(0, Number(e.target.value)) } })} /></Field>)}
          </div>
          <Button variant="ghost" className="mt-2" onClick={() => setPrefs({ scoreWeights: DEFAULT_WEIGHTS })}>{t('Restablecer pesos', 'Reset weights')}</Button>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">{t('Privacidad y datos', 'Privacy and data')}</h2>
          <ul className="mb-3 list-inside list-disc space-y-1 text-sm text-muted">
            <li>{t('El video y las imágenes se procesan en tu dispositivo; la app no hace peticiones a servidores externos.', 'Video and images are processed on your device; the app makes no requests to external servers.')}</li>
            <li>{t('Datos guardados localmente: métricas de sesiones, puntos de pose (para la reproducción), tu plan, dolor autorreportado y notas.', 'Locally stored data: session metrics, pose points (for replay), your plan, self-reported pain and notes.')}</li>
            <li>{t('Los datos de salud son datos sensibles. Si compartes un archivo exportado, tú decides con quién.', 'Health data are sensitive data. If you share an exported file, you decide with whom.')}</li>
          </ul>
          {check(t('Guardar videos de las sesiones en este dispositivo', 'Store session videos on this device'), prefs.keepVideos, (v) => setPrefs({ keepVideos: v }), t('Desactivado por defecto. Permite revisar el video junto a las métricas y comparar sesiones. Nunca se suben.', 'Off by default. Lets you review video with the metrics and compare sessions. Never uploaded.'))}
          <dl className="mt-3 grid grid-cols-3 gap-2 text-sm tabular">
            <div><dt className="text-xs text-muted">{t('Sesiones guardadas', 'Stored sessions')}</dt><dd data-testid="stored-count">{count}</dd></div>
            <div><dt className="text-xs text-muted">{t('Almacenamiento usado', 'Storage used')}</dt><dd>{usage}</dd></div>
            <div><dt className="text-xs text-muted">{t('Consentimiento', 'Consent')}</dt><dd>{prefs.consentAt ? new Date(prefs.consentAt).toLocaleDateString() : '–'}</dd></div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={async () => download(`remotion-backup-${new Date().toISOString().slice(0, 10)}.json`, sessionsJson(await listSessions(), { includeSeries: true, includePose: true, removePersonal: false }), 'application/json')}>{t('Exportar todos mis datos (JSON)', 'Export all my data (JSON)')}</Button>
            <Button variant="danger" data-testid="wipe" onClick={async () => { if (window.confirm(t('Se eliminarán de forma permanente todas las sesiones, videos, tu plan y tus preferencias. ¿Continuar?', 'All sessions, videos, your plan and preferences will be permanently deleted. Continue?'))) { await wipeAll(); setPrefs({ ...DEFAULT_PREFS, lang: prefs.lang }); setDone(String(Date.now())); } }}><Trash2 size={16} aria-hidden />{t('Eliminar todos los datos locales', 'Delete all local data')}</Button>
          </div>
          {done && <p className="mt-2 text-sm" role="status">✓ {t('Datos locales eliminados.', 'Local data deleted.')}</p>}
          <div className="mt-4"><Notice tone="info" title={t('Protección de datos', 'Data protection')}>{t('Diseñado siguiendo los principios de la Ley N.° 29733 del Perú y su reglamento (D.S. 016-2024-JUS): consentimiento expreso, finalidad, minimización y control del titular. Esto no constituye una certificación de cumplimiento normativo.', 'Designed following the principles of Peru\'s Law No. 29733 and its regulation (D.S. 016-2024-JUS): express consent, purpose limitation, minimisation and data-subject control. This is not a certification of regulatory compliance.')}</Notice></div>
        </Card>
      </div>
    </div>
  );
}
