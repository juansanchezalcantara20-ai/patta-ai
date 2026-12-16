import { MUSCLES, muscleById } from '@/data/muscles';
import { usePrefs } from '@/i18n';
import { Notice } from './ui';

/**
 * Original schematic of the lower leg (lateral and posterior views), drawn for
 * this project. Educational only: colours mark structures ANATOMICALLY
 * ASSOCIATED with the selected movement, not measured muscle activity.
 */
const LATERAL: Record<string, string> = {
  gastrocnemius: 'M70,30 C56,75 54,125 64,165 C74,160 82,140 84,110 C86,80 82,50 78,30 Z',
  soleus: 'M64,165 C68,200 76,230 84,250 C90,235 92,200 90,170 C88,150 86,130 84,112 C82,140 74,160 64,165 Z',
  achilles: 'M84,250 C84,270 80,295 76,318 L84,320 C88,298 92,272 92,250 Z',
  fibularis: 'M92,40 C96,100 98,160 98,210 C98,240 100,262 104,282 C108,292 116,300 126,304 L124,310 C112,306 100,296 96,284 C90,262 88,236 88,206 C88,150 86,100 84,40 Z',
  extensors: 'M100,40 C104,100 106,160 106,215 C106,245 110,270 118,288 L150,318 L146,322 L112,294 C104,274 100,246 100,214 C100,160 96,100 94,40 Z',
  tibialis_anterior: 'M118,30 C126,80 128,140 122,200 C120,225 119,250 122,280 L132,300 L127,303 L116,282 C112,250 110,220 110,190 C108,130 108,80 106,30 Z',
};
const POSTERIOR: Record<string, string> = {
  gastrocnemius: 'M62,28 C50,70 50,120 66,160 L98,160 L100,28 Z M138,28 C150,70 150,120 134,160 L102,160 L100,28 Z',
  soleus: 'M58,120 C58,170 72,215 88,246 L112,246 C128,215 142,170 142,120 C138,150 134,160 134,160 L66,160 C66,160 62,150 58,120 Z',
  achilles: 'M88,246 C92,270 94,295 94,318 L106,318 C106,295 108,270 112,246 Z',
  tibialis_posterior: 'M118,170 C122,210 122,250 118,285 C116,300 112,312 104,322 L110,326 C120,314 124,300 126,284 C130,250 130,210 126,170 Z',
  fibularis: 'M74,170 C72,210 74,250 80,285 C82,298 84,308 82,322 L76,322 C76,308 74,298 72,286 C66,250 64,210 66,170 Z',
};

export function AnatomyDiagram({ highlight }: { highlight: string[] }) {
  const { t, l } = usePrefs();
  const on = new Set(highlight);
  const fill = (id: string) => (on.has(id) ? muscleById(id)!.color : 'var(--line)');
  const op = (id: string) => (on.has(id) ? 0.95 : 0.45);
  const offDiagram = highlight.filter((id) => ['quadriceps', 'gluteals'].includes(id));
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <figure className="rounded-xl border border-line bg-surface2 p-2">
          <svg viewBox="30 0 180 360" role="img" aria-label={t('Vista lateral de la pierna y el pie', 'Lateral view of the lower leg and foot')} className="mx-auto h-64 w-full">
            <path d="M72,10 C55,70 50,130 62,190 C70,230 80,255 82,275 C78,295 66,310 68,328 C70,340 85,342 100,342 L178,342 C192,342 194,328 182,322 L128,292 C120,280 120,262 122,245 C128,190 134,120 128,10 Z" fill="var(--surface)" stroke="var(--muted)" strokeWidth="2" />
            {Object.entries(LATERAL).map(([id, d]) => <path key={id} d={d} fill={fill(id)} opacity={op(id)} stroke="var(--ink)" strokeOpacity="0.25" strokeWidth="1" />)}
            <circle cx="106" cy="286" r="8" fill="none" stroke={on.has('talocrural') ? '#0ea5e9' : 'var(--muted)'} strokeWidth={on.has('talocrural') ? 3.5 : 1.5} strokeDasharray="4 3" />
            <ellipse cx="104" cy="306" rx="12" ry="6" fill="none" stroke={on.has('subtalar') ? '#0ea5e9' : 'var(--muted)'} strokeWidth={on.has('subtalar') ? 3.5 : 1.2} strokeDasharray="4 3" />
            <g stroke={on.has('lateral_ligaments') ? '#ca8a04' : 'var(--muted)'} strokeWidth={on.has('lateral_ligaments') ? 4 : 1.5} strokeLinecap="round">
              <line x1="106" y1="290" x2="126" y2="298" /><line x1="104" y1="292" x2="96" y2="316" /><line x1="102" y1="288" x2="88" y2="294" />
            </g>
          </svg>
          <figcaption className="text-center text-xs text-muted">{t('Vista lateral', 'Lateral view')}</figcaption>
        </figure>
        <figure className="rounded-xl border border-line bg-surface2 p-2">
          <svg viewBox="30 0 140 360" role="img" aria-label={t('Vista posterior de la pierna', 'Posterior view of the lower leg')} className="mx-auto h-64 w-full">
            <path d="M58,10 C44,70 44,130 60,190 C70,225 84,250 88,280 C88,300 82,318 80,332 C80,342 120,342 120,332 C118,318 112,300 112,280 C116,250 130,225 140,190 C156,130 156,70 142,10 Z" fill="var(--surface)" stroke="var(--muted)" strokeWidth="2" />
            {Object.entries(POSTERIOR).map(([id, d]) => <path key={id} d={d} fill={fill(id)} opacity={op(id)} stroke="var(--ink)" strokeOpacity="0.25" strokeWidth="1" />)}
          </svg>
          <figcaption className="text-center text-xs text-muted">{t('Vista posterior', 'Posterior view')}</figcaption>
        </figure>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {MUSCLES.filter((m) => on.has(m.id)).map((m) => (
          <li key={m.id} className="flex gap-2 rounded-lg border border-line p-2 text-sm">
            <span aria-hidden className="mt-1 h-3.5 w-3.5 shrink-0 rounded-sm border border-ink/30" style={{ background: m.color }} />
            <span><span className="font-semibold">{l(m.name)}</span>{offDiagram.includes(m.id) && <span className="text-xs text-muted"> ({t('fuera del diagrama', 'not in diagram')})</span>}<br /><span className="text-muted">{l(m.role)}</span></span>
          </li>
        ))}
      </ul>
      <div className="mt-3">
        <Notice tone="info" title={t('Qué muestra y qué no', 'What this shows and what it does not')}>
          {t('1) Color = grupo anatómicamente asociado al ejercicio. 2) El movimiento observado se mide aparte con la cámara. 3) La activación muscular real NO puede medirse con una cámara: esto no es una electromiografía ni una prueba de recuperación ligamentaria.',
            '1) Colour = group anatomically associated with the exercise. 2) Observed movement is measured separately by the camera. 3) Real muscle activation CANNOT be measured with a camera: this is not electromyography nor a test of ligament healing.')}
        </Notice>
      </div>
    </div>
  );
}
