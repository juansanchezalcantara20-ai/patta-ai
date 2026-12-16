import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Session } from '@/types';
import { usePrefs } from '@/i18n';

export const chartTheme = (dark: boolean) => ({ grid: dark ? '#23406a' : '#d7e0ec', axis: dark ? '#a3b6cf' : '#4a5d78', a: dark ? '#2dd4bf' : '#0f766e', b: dark ? '#7dd3fc' : '#1d4ed8', c: dark ? '#fbbf24' : '#b45309', d: dark ? '#fb7185' : '#be123c', tipBg: dark ? '#0c1d36' : '#ffffff', ink: dark ? '#eaf2fb' : '#0b1e3a' });

/** Primary signal over time with repetition windows and a playback cursor. */
export function SignalChart({ session, unit, cursor, onSeek, height = 220 }: { session: Session; unit: string; cursor?: number; onSeek?: (t: number) => void; height?: number }) {
  const { t, dark } = usePrefs();
  const c = chartTheme(dark);
  const s = session.series;
  if (!s || !s.t.length) return null;
  const step = Math.max(1, Math.floor(s.t.length / 600));
  const data = s.t.filter((_, i) => i % step === 0).map((tt, k) => ({ t: tt / 1000, raw: s.raw[k * step], f: s.filtered[k * step] }));
  return (
    <div style={{ height }} role="img" aria-label={t('Gráfico temporal de la señal medida con las repeticiones marcadas', 'Time chart of the measured signal with repetitions marked')}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }} onClick={(e) => { const v = (e as { activeLabel?: number | string } | null)?.activeLabel; if (onSeek && v !== undefined) onSeek(Number(v) * 1000); }}>
          <CartesianGrid stroke={c.grid} strokeDasharray="3 3" />
          <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} tick={{ fill: c.axis, fontSize: 11 }} tickFormatter={(v: number) => `${v.toFixed(0)}s`} stroke={c.axis} />
          <YAxis tick={{ fill: c.axis, fontSize: 11 }} stroke={c.axis} unit={unit === '°' ? '°' : ''} />
          <Tooltip contentStyle={{ background: c.tipBg, border: `1px solid ${c.grid}`, borderRadius: 8, color: c.ink, fontSize: 12 }} labelFormatter={(v) => `${Number(v).toFixed(2)} s`} formatter={(v, n) => [`${Number(v).toFixed(1)} ${unit}`, n === 'f' ? t('Filtrada', 'Filtered') : t('Original', 'Raw')]} />
          {session.reps.map((r) => (
            <ReferenceArea key={r.index} x1={r.startT / 1000} x2={r.endT / 1000} fill={r.discarded ? '#94a3b8' : r.complete ? c.a : c.c} fillOpacity={0.14}
              label={{ value: `${r.index}${r.discarded ? '✕' : r.complete ? '' : '!'}`, position: 'insideTop', fill: c.axis, fontSize: 11 }} />
          ))}
          <Line type="monotone" dataKey="raw" stroke={c.axis} strokeWidth={1} dot={false} strokeOpacity={0.55} isAnimationActive={false} connectNulls={false} />
          <Line type="monotone" dataKey="f" stroke={c.a} strokeWidth={2.2} dot={false} isAnimationActive={false} connectNulls={false} />
          {cursor !== undefined && <ReferenceLine x={cursor / 1000} stroke={c.d} strokeWidth={2} />}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
