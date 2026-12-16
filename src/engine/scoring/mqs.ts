import type { ExerciseDefinition, ExerciseParams, QualityAssessment, QualityScore, ScoreComponent, SessionMetrics } from '@/types';

/**
 * Movement Quality Score — EXPERIMENTAL.
 * Expresses compliance with the technical goals configured for the session.
 * It is NOT a healing percentage and its default weights are NOT clinically
 * validated; they are editable in Settings and the breakdown is always shown.
 * No component rewards moving faster, further than the goal, or harder.
 */
export const DEFAULT_WEIGHTS: Record<string, number> = { completion: 25, range: 25, tempo: 15, consistency: 20, control: 15, stability: 50, duration: 50 };
export const MIN_REPS_FOR_SCORE = 3;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export function computeScore(ex: ExerciseDefinition, p: ExerciseParams, m: SessionMetrics, q: QualityAssessment, weights = DEFAULT_WEIGHTS): QualityScore {
  const na = (reason: string): QualityScore => ({ evaluable: false, total: null, components: [], reasonNotEvaluable: reason, experimental: true });
  if (q.grade === 'poor') return na('capture_quality');
  const comps: ScoreComponent[] = [];
  if (ex.mode === 'hold') {
    if (!m.hold || m.hold.durationMs < 3000) return na('insufficient_data');
    comps.push({ id: 'stability', weight: weights.stability, value: clamp01(1 - m.hold.swayRms / p.swayLossThreshold), detail: 'sway_rms/threshold' });
    comps.push({ id: 'duration', weight: weights.duration, value: p.targetHoldMs ? clamp01(m.hold.longestStableMs / p.targetHoldMs) : null, detail: 'longest_stable/target' });
  } else if (ex.mode === 'reps') {
    if (m.repsTotal < MIN_REPS_FOR_SCORE) return na('insufficient_reps');
    comps.push({ id: 'completion', weight: weights.completion, value: m.repsComplete / m.repsTotal, detail: 'complete/total' });
    comps.push({ id: 'range', weight: weights.range, value: p.targetRom && m.amplitudeMean !== null ? clamp01(m.amplitudeMean / p.targetRom) : null, detail: 'min(1, amplitude/target)' });
    comps.push({ id: 'tempo', weight: weights.tempo, value: p.targetTempoMs && m.tempoMeanMs !== null ? clamp01(1 - Math.abs(m.tempoMeanMs - p.targetTempoMs) / p.targetTempoMs) : null, detail: '1-|tempo-target|/target' });
    comps.push({ id: 'consistency', weight: weights.consistency, value: m.romCv !== null ? clamp01(1 - m.romCv / 0.3) : null, detail: '1-CV(rom)/0.30' });
    comps.push({ id: 'control', weight: weights.control, value: m.compensationRate !== null ? 1 - m.compensationRate : null, detail: '1-compensation_rate' });
  } else return na('manual');
  const avail = comps.filter((c) => c.value !== null && c.weight > 0);
  const wsum = avail.reduce((a, c) => a + c.weight, 0);
  if (!avail.length || wsum <= 0) return na('insufficient_data');
  const total = avail.reduce((a, c) => a + c.weight * (c.value as number), 0) / wsum;
  return { evaluable: true, total: Math.round(total * 100), components: comps, experimental: true };
}
