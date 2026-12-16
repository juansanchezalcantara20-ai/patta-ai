import type { ExercisePlan, Session } from '@/types';

/**
 * Two sessions are comparable only if they measure the same thing the same way:
 * same exercise, side, metrics methodology, non-poor capture, and both from
 * real captures (synthetic demo data is never mixed with real data).
 */
export function comparable(a: Session, b: Session): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (a.exerciseId !== b.exerciseId) reasons.push('exercise');
  if (a.side !== b.side) reasons.push('side');
  if (a.metricsVersion !== b.metricsVersion) reasons.push('metrics_version');
  if (a.synthetic !== b.synthetic) reasons.push('synthetic');
  if (a.source === 'manual' || b.source === 'manual') reasons.push('manual');
  if (a.quality?.grade === 'poor' || b.quality?.grade === 'poor') reasons.push('capture_quality');
  return { ok: reasons.length === 0, reasons };
}

export interface TrendPoint { id: string; date: string; label: string; rom: number | null; tempo: number | null; romCv: number | null; score: number | null; reps: number; painBefore: number | null; painDuring: number | null; painAfter: number | null; coverage: number | null; hold: number | null; comparable: boolean }

export function trend(sessions: Session[]): TrendPoint[] {
  const measured = sessions.filter((s) => s.source !== 'manual');
  const ref = measured[measured.length - 1];
  return sessions.map((s) => {
    const ok = ref ? s.source !== 'manual' && comparable(s, ref).ok : false;
    return {
      id: s.id, date: s.createdAt, label: new Date(s.createdAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short' }),
      rom: ok ? s.metrics.amplitudeMean : null, tempo: ok && s.metrics.tempoMeanMs !== null ? s.metrics.tempoMeanMs / 1000 : null,
      romCv: ok && s.metrics.romCv !== null ? s.metrics.romCv * 100 : null,
      score: ok && s.score?.evaluable ? s.score.total : null,
      reps: s.manual?.reps ?? s.metrics.repsTotal,
      painBefore: s.pain.before, painDuring: s.pain.during, painAfter: s.pain.after,
      coverage: s.quality ? s.quality.coverage * 100 : null,
      hold: ok && s.metrics.hold ? s.metrics.hold.longestStableMs / 1000 : null,
      comparable: ok,
    };
  });
}

const dayKey = (iso: string) => iso.slice(0, 10);

export interface Adherence { sessions: number; activeDays: number; exercises: number; last7: number; weeks: { week: string; sessions: number }[]; plan: { exerciseId: string; target: number | null; done: number }[] }

export function adherence(sessions: Session[], plan: ExercisePlan | null, now = new Date()): Adherence {
  const real = sessions.filter((s) => !s.synthetic);
  const days = new Set(real.map((s) => dayKey(s.createdAt)));
  const weekAgo = now.getTime() - 7 * 864e5;
  const recent = real.filter((s) => new Date(s.createdAt).getTime() >= weekAgo);
  const weeks = new Map<string, number>();
  for (let i = 7; i >= 0; i--) {
    const start = new Date(now.getTime() - (i + 1) * 7 * 864e5), end = new Date(now.getTime() - i * 7 * 864e5);
    weeks.set(end.toISOString().slice(5, 10), real.filter((s) => { const t = new Date(s.createdAt).getTime(); return t > start.getTime() && t <= end.getTime(); }).length);
  }
  return {
    sessions: real.length, activeDays: days.size, exercises: new Set(real.map((s) => s.exerciseId)).size, last7: recent.length,
    weeks: [...weeks].map(([week, n]) => ({ week, sessions: n })),
    plan: (plan?.items ?? []).map((it) => ({ exerciseId: it.exerciseId, target: it.weeklyFrequency, done: new Set(recent.filter((s) => s.exerciseId === it.exerciseId).map((s) => dayKey(s.createdAt))).size })),
  };
}

/** Latest comparable left/right pair for an exercise (visible symmetry, descriptive only). */
export function bilateral(sessions: Session[], exerciseId: string): { left: Session; right: Session } | null {
  const ok = sessions.filter((s) => s.exerciseId === exerciseId && s.source !== 'manual' && s.quality?.grade !== 'poor');
  const left = [...ok].reverse().find((s) => s.side === 'left');
  const right = [...ok].reverse().find((s) => s.side === 'right' && (!left || (s.synthetic === left.synthetic && s.metricsVersion === left.metricsVersion)));
  return left && right ? { left, right } : null;
}
