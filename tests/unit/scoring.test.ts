import { describe, expect, it } from 'vitest';
import { exerciseById } from '@/data/exercises';
import { computeScore } from '@/engine/scoring/mqs';
import { generateObservations } from '@/engine/feedback/rules';
import type { QualityAssessment, SessionMetrics } from '@/types';
import { EMPTY_PAIN } from '@/engine/session/build';

const ex = exerciseById('dorsiflexion')!;
const q = (o: Partial<QualityAssessment> = {}): QualityAssessment => ({ framesTotal: 300, framesValid: 295, coverage: 0.98, meanConfidence: 0.9, minConfidence: 0.7, fps: 30, discardedJumps: 0, lowConfidenceEvents: 0, repsEvaluable: 8, repsDiscarded: 0, grade: 'good', reasons: [], ...o });
const m = (o: Partial<SessionMetrics> = {}): SessionMetrics => ({ repsTotal: 8, repsComplete: 8, repsIncomplete: 0, durationMs: 30000, timeUnderMovementMs: 20000, tempoMeanMs: 2500, tempoCv: 0.05, romMean: 15, romMax: 16, romMin: 14, romCv: 0.05, amplitudeMean: 15, compensationRate: 0, hold: null, ...o });

describe('Movement Quality Score (experimental)', () => {
  it('is not evaluable with poor capture or too few repetitions', () => {
    expect(computeScore(ex, ex.defaults, m(), q({ grade: 'poor' })).evaluable).toBe(false);
    expect(computeScore(ex, ex.defaults, m({ repsTotal: 2, repsComplete: 2 }), q()).evaluable).toBe(false);
  });
  it('omits goal-based components when no goal is configured', () => {
    const s = computeScore(ex, ex.defaults, m(), q());
    expect(s.components.find((c) => c.id === 'range')!.value).toBeNull();
    expect(s.components.find((c) => c.id === 'tempo')!.value).toBeNull();
    expect(s.evaluable).toBe(true);
  });
  it('never rewards exceeding the range goal or moving faster', () => {
    const p = { ...ex.defaults, targetRom: 15, targetTempoMs: 2500 };
    const at = computeScore(ex, p, m(), q()).total!;
    const beyond = computeScore(ex, p, m({ amplitudeMean: 30 }), q()).total!;
    const faster = computeScore(ex, p, m({ tempoMeanMs: 1200 }), q()).total!;
    expect(beyond).toBe(at);
    expect(faster).toBeLessThan(at);
  });
  it('weights are configurable', () => {
    const p = { ...ex.defaults, targetRom: 30 };
    const a = computeScore(ex, p, m(), q(), { completion: 0, range: 100, tempo: 0, consistency: 0, control: 0 }).total;
    expect(a).toBe(50);
  });
});

describe('feedback safety and wording', () => {
  it('raises a safety observation on high self-reported pain', () => {
    const obs = generateObservations({ exercise: ex, params: ex.defaults, metrics: m(), quality: q(), reps: [], calibration: { t: 0, baseline: {}, method: 'auto_static_median', windowMs: 1500, frames: 40 }, pain: { ...EMPTY_PAIN, during: 8 } });
    expect(obs[0].kind).toBe('safety');
  });
  it('is purely descriptive without professional goals and never prescribes more load/range', () => {
    const obs = generateObservations({ exercise: ex, params: ex.defaults, metrics: m(), quality: q(), reps: [], calibration: { t: 0, baseline: {}, method: 'auto_static_median', windowMs: 1500, frames: 40 }, pain: EMPTY_PAIN });
    expect(obs.every((o) => o.kind === 'info')).toBe(true);
    const banned = /(aumenta|incrementa|más resistencia|increase|push harder|more resistance|curad|healed|recuperación al)/i;
    expect(obs.some((o) => banned.test(o.text.es) || banned.test(o.text.en))).toBe(false);
  });
});
