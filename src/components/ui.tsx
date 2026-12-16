import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, CircleSlash, Eye, Info, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ObservationKind } from '@/types';
import { usePrefs } from '@/i18n';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
const BTN: Record<BtnVariant, string> = {
  primary: 'bg-navy-900 text-white hover:bg-navy-800 dark:bg-teal-400 dark:text-navy-950 dark:hover:bg-teal-300',
  secondary: 'bg-surface text-ink border border-line hover:bg-surface2',
  ghost: 'text-ink hover:bg-surface2',
  danger: 'bg-red-700 text-white hover:bg-red-800',
};
const btnBase = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold min-h-11 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  return <button type="button" {...p} className={cx(btnBase, BTN[variant], className)} />;
}
export function LinkButton({ to, variant = 'primary', className, children }: { to: string; variant?: BtnVariant; className?: string; children: ReactNode }) {
  return <Link to={to} className={cx(btnBase, BTN[variant], className)}>{children}</Link>;
}

export function Card({ className, children, as: As = 'section', ...rest }: { className?: string; children: ReactNode; as?: 'section' | 'div' | 'article' } & Record<string, unknown>) {
  return <As {...rest} className={cx('rounded-2xl border border-line bg-surface p-4 sm:p-5 shadow-sm', className)}>{children}</As>;
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'teal' | 'amber' | 'red' | 'blue'; children: ReactNode }) {
  const tones = {
    neutral: 'bg-surface2 text-ink border-line', teal: 'bg-teal-50 text-teal-900 border-teal-300 dark:bg-teal-950 dark:text-teal-200 dark:border-teal-700',
    amber: 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-700',
    red: 'bg-red-50 text-red-900 border-red-300 dark:bg-red-950 dark:text-red-200 dark:border-red-700',
    blue: 'bg-sky-50 text-sky-900 border-sky-300 dark:bg-sky-950 dark:text-sky-200 dark:border-sky-700',
  };
  return <span className={cx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold', tones[tone])}>{children}</span>;
}

export function Stat({ label, value, unit, hint }: { label: string; value: ReactNode; unit?: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface2 p-3">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular">{value}{unit && <span className="ml-1 whitespace-nowrap text-xs font-medium text-muted">{unit}</span>}</div>
      {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
    </div>
  );
}

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      {hint && <span className="ml-1 text-xs text-muted">{hint}</span>}
      <div className="mt-1">{children}</div>
    </label>
  );
}
export const inputCls = 'w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm min-h-11';

/** 0–10 numeric rating scale; fully keyboard operable radio group. */
export function Scale({ label, value, onChange, lowLabel, highLabel }: { label: string; value: number | null; onChange: (v: number | null) => void; lowLabel: string; highLabel: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}{value !== null && <span className="ml-2 tabular text-muted">{value}/10</span>}</legend>
      <div className="mt-1.5 flex flex-wrap gap-1" role="radiogroup" aria-label={label}>
        {Array.from({ length: 11 }, (_, i) => (
          <button key={i} type="button" role="radio" aria-checked={value === i} onClick={() => onChange(value === i ? null : i)}
            className={cx('h-9 w-9 rounded-lg border text-sm font-semibold tabular', value === i ? 'border-transparent bg-navy-900 text-white dark:bg-teal-400 dark:text-navy-950' : 'border-line bg-surface hover:bg-surface2')}>{i}</button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted"><span>0 · {lowLabel}</span><span>10 · {highLabel}</span></div>
    </fieldset>
  );
}

const OBS: Record<ObservationKind, { icon: typeof Info; tone: string; es: string; en: string }> = {
  info: { icon: Info, tone: 'border-sky-300 bg-sky-50 text-sky-950 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-100', es: 'Información', en: 'Information' },
  goal_met: { icon: CheckCircle2, tone: 'border-teal-300 bg-teal-50 text-teal-950 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-100', es: 'Objetivo alcanzado', en: 'Goal met' },
  review: { icon: Eye, tone: 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100', es: 'Aspecto que puede revisarse', en: 'Worth reviewing' },
  unavailable: { icon: CircleSlash, tone: 'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100', es: 'Medición no disponible', en: 'Measurement unavailable' },
  safety: { icon: ShieldAlert, tone: 'border-red-400 bg-red-50 text-red-950 dark:border-red-700 dark:bg-red-950 dark:text-red-100', es: 'Advertencia de seguridad', en: 'Safety warning' },
};
/** Observation kinds are conveyed by icon + text label, never by colour alone. */
export function ObservationTag({ kind }: { kind: ObservationKind }) {
  const { t } = usePrefs();
  const o = OBS[kind]; const Icon = o.icon;
  return <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold', o.tone)}><Icon size={13} aria-hidden />{t(o.es, o.en)}</span>;
}
export const obsTone = (k: ObservationKind) => OBS[k].tone;

export function Notice({ tone = 'info', title, children }: { tone?: 'info' | 'warn' | 'danger'; title?: string; children: ReactNode }) {
  const tones = { info: OBS.info.tone, warn: OBS.review.tone, danger: OBS.safety.tone };
  const Icon = tone === 'info' ? Info : AlertTriangle;
  return (
    <div role={tone === 'danger' ? 'alert' : 'note'} className={cx('flex gap-3 rounded-xl border p-3 text-sm', tones[tone])}>
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden />
      <div>{title && <div className="font-semibold">{title}</div>}<div>{children}</div></div>
    </div>
  );
}

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  const { t } = usePrefs();
  return (
    <p className={cx('text-muted', compact ? 'text-xs' : 'text-sm')}>
      {t('ReMotion AI es un proyecto experimental de seguimiento de movimiento. No es un dispositivo médico, no diagnostica y no sustituye a tu fisioterapeuta o médico.',
        'ReMotion AI is an experimental movement-tracking project. It is not a medical device, does not diagnose and does not replace your physiotherapist or physician.')}
    </p>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line p-8 text-center"><div className="font-semibold">{title}</div><div className="mx-auto mt-2 max-w-md text-sm text-muted">{children}</div></div>;
}

export { cx };
