import { describe, expect, it } from 'vitest';
import { EXERCISES, exerciseById } from '@/data/exercises';
import { generateSynthetic, DEFAULT_SYNTH_REPS, type SynthRep } from '@/engine/pose/synthetic';
import { analyzeFrames, composeSession } from '@/engine/session/build';
import type { Side } from '@/types';

const CLEAN: SynthRep[] = Array.from({ length: 6 }, () => ({ amp: 1, outMs: 1100, holdMs: 300, returnMs: 1200, restMs: 800 }));
const analyze = (id: string, side: Side, o: Partial<Parameters<typeof generateSynthetic>[0]> = {}) => {
  const ex = exerciseById(id)!;
  const synth = generateSynthetic({ script: ex.synth, side, ...o });
  return { ex, synth, res: analyzeFrames(synth.frames, ex, side, ex.defaults) };
};

describe('end-to-end engine on synthetic sequences (not clinical validation)', () => {
  const repExercises = EXERCISES.filter((e) => e.mode === 'reps' && e.status === 'engine_tested_synthetic');
  for (const ex of repExercises) {
    for (const side of ['left', 'right'] as Side[]) {
      it(`${ex.id} (${side}): exact count and amplitude within tolerance`, () => {
        const { synth, res } = analyze(ex.id, side, { reps: CLEAN });
        expect(res.calibration).not.toBeNull();
        expect(res.metrics.repsTotal).toBe(6);
        expect(res.metrics.repsComplete).toBe(6);
        const err = res.reps.map((r, i) => Math.abs(r.amplitude - synth.truth.amplitudes[i]));
        const mae = err.reduce((a, b) => a + b, 0) / err.length;
        // Acceptance: MAE ≤ 2 units (deg or %) with landmark noise σ = 0.15 % of image height.
        expect(mae).toBeLessThan(2);
        expect(res.quality.coverage).toBeGreaterThan(0.95);
      });
    }
  }

  // Experimental engines are only checked noise-free: with realistic landmark noise the
  // frontal foot vector is too short to be measured reliably (documented limitation).
  for (const ex of EXERCISES.filter((e) => e.mode === 'reps' && e.status === 'experimental')) {
    it(`${ex.id} [experimental]: counts on a noise-free sequence only`, () => {
      const { res } = analyze(ex.id, 'right', { reps: CLEAN, noise: 0 });
      expect(res.metrics.repsTotal).toBe(6);
    });
  }
  it('experimental frontal foot signal is NOT reliable under realistic noise (kept experimental)', () => {
    const { synth, res } = analyze('inversion', 'right', { reps: CLEAN, noise: 0.003 });
    const ok = res.metrics.repsComplete === 6 && res.reps.every((r, i) => Math.abs(r.amplitude - synth.truth.amplitudes[i]) < 2);
    expect(ok).toBe(false);
  });

  it('demo script: detects the planted incomplete, fast and compensated repetitions', () => {
    const { ex, res } = analyze('dorsiflexion', 'right');
    expect(res.metrics.repsTotal).toBe(DEFAULT_SYNTH_REPS.length);
    expect(res.reps[3].complete).toBe(false);
    expect(res.reps[3].incompleteReason).toBe('low_amplitude');
    expect(res.reps[4].compensations.map((c) => c.id)).toContain('knee_motion');
    expect(res.reps[5].durationMs).toBeLessThan(res.reps[0].durationMs * 0.6);
    const s = composeSession({ exercise: ex, side: 'right', source: 'demo', params: { ...ex.defaults, targetRom: 14, targetTempoMs: 2600 }, result: res });
    const ids = s.observations.map((o) => o.id);
    expect(ids).toContain('incomplete');
    expect(ids).toContain('comp_knee_motion');
    expect(ids).toContain('tempo_fast');
    expect(s.observations.every((o) => o.metric && o.rule && o.text.es && o.text.en)).toBe(true);
    expect(s.synthetic).toBe(true);
  });

  it('landscape and portrait frames give the same amplitudes (aspect handling)', () => {
    const a = analyze('plantarflexion', 'left', { reps: CLEAN, width: 720, height: 1280, noise: 0 }).res;
    const b = analyze('plantarflexion', 'left', { reps: CLEAN, width: 1920, height: 1080, noise: 0 }).res;
    expect(a.metrics.amplitudeMean!).toBeCloseTo(b.metrics.amplitudeMean!, 1);
  });

  it('relative measurement is robust to camera roll for the shank–foot angle', () => {
    const a = analyze('dorsiflexion', 'right', { reps: CLEAN, noise: 0 }).res;
    const b = analyze('dorsiflexion', 'right', { reps: CLEAN, noise: 0, roll: 12 }).res;
    expect(Math.abs(a.metrics.amplitudeMean! - b.metrics.amplitudeMean!)).toBeLessThan(0.5);
  });

  it('occlusion: reps overlapping a foot dropout are discarded, not invented', () => {
    const { res } = analyze('dorsiflexion', 'right', { reps: CLEAN, dropouts: [[6800, 8500]] });
    expect(res.reps.some((r) => r.discarded === 'tracking_lost')).toBe(true);
    expect(res.metrics.repsTotal).toBeLessThan(6);
    expect(res.quality.repsDiscarded).toBeGreaterThan(0);
    expect(res.quality.lowConfidenceEvents).toBeGreaterThan(0);
    expect(res.quality.coverage).toBeLessThan(0.95);
  });

  it('no person: nothing is measured and no score is produced', () => {
    const ex = exerciseById('dorsiflexion')!;
    const frames = Array.from({ length: 120 }, (_, i) => ({ t: i * 33.3, width: 720, height: 1280, landmarks: null }));
    const res = analyzeFrames(frames, ex, 'right', ex.defaults);
    expect(res.calibration).toBeNull();
    expect(res.metrics.repsTotal).toBe(0);
    const s = composeSession({ exercise: ex, side: 'right', source: 'video', params: ex.defaults, result: res });
    expect(s.score!.evaluable).toBe(false);
    expect(s.observations[0].kind).toBe('unavailable');
  });

  it('heavy noise degrades gracefully (count within ±1)', () => {
    const { res } = analyze('heel_raise_bilateral', 'right', { reps: CLEAN, noise: 0.004 });
    expect(Math.abs(res.metrics.repsTotal - 6)).toBeLessThanOrEqual(1);
  });

  it('balance hold: duration, sway and loss events', () => {
    const calm = analyze('balance_single', 'right', { holdMs: 12000, swayAmp: 1.2 }).res;
    expect(calm.metrics.hold!.durationMs).toBeGreaterThan(11000);
    expect(calm.metrics.hold!.swayRms).toBeLessThan(2);
    expect(calm.metrics.hold!.lossEvents).toHaveLength(0);
    const shaky = analyze('balance_single', 'right', { holdMs: 12000, swayAmp: 14 }).res;
    expect(shaky.metrics.hold!.swayRms).toBeGreaterThan(calm.metrics.hold!.swayRms * 3);
    expect(shaky.metrics.hold!.lossEvents.length).toBeGreaterThan(0);
  });

  it('low frame rate (12 fps) still counts correctly', () => {
    const { res } = analyze('step_down', 'left', { reps: CLEAN, fps: 12 });
    expect(res.metrics.repsTotal).toBe(6);
  });
});
