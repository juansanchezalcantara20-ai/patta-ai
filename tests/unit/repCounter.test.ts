import { describe, expect, it } from 'vitest';
import { RepCounter } from '@/engine/repetitions/repCounter';

const cfg = { startThreshold: 4, minAmplitude: 8, hysteresis: 2.5, minRepMs: 500, maxGapMs: 500 };
/** Builds a signal from segments [targetValue, durationMs] with cosine easing at 30 fps. */
function run(segs: [number | null, number][], c = new RepCounter(cfg)) {
  let t = 0, v = 0;
  for (const [target, dur] of segs) {
    const n = Math.round(dur / (1000 / 30));
    for (let i = 1; i <= n; i++) {
      t += 1000 / 30;
      if (target === null) c.push(t, null);
      else c.push(t, v + (target - v) * (0.5 - 0.5 * Math.cos((Math.PI * i) / n)));
    }
    if (target !== null) v = target;
  }
  return c;
}

describe('repetition state machine', () => {
  it('counts complete repetitions and measures amplitude and phases', () => {
    const c = run([[0, 500], [15, 1000], [15, 400], [0, 1200], [0, 500], [14, 1000], [0, 1000], [0, 500]]);
    expect(c.reps).toHaveLength(2);
    expect(c.reps.every((r) => r.complete)).toBe(true);
    expect(c.reps[0].amplitude).toBeCloseTo(15, 1);
    expect(c.reps[0].holdMs).toBeGreaterThan(300);
    expect(c.reps[0].outMs).toBeGreaterThan(500);
    expect(c.reps[0].returnMs).toBeGreaterThan(c.reps[0].outMs);
  });
  it('flags low-amplitude repetitions as incomplete', () => {
    const c = run([[0, 300], [6, 800], [0, 800], [0, 300]]);
    expect(c.reps).toHaveLength(1);
    expect(c.reps[0].complete).toBe(false);
    expect(c.reps[0].incompleteReason).toBe('low_amplitude');
  });
  it('ignores sub-threshold noise', () => {
    const c = run([[0, 300], [3, 400], [0, 400], [2.5, 300], [0, 300]]);
    expect(c.reps).toHaveLength(0);
  });
  it('does not split a repetition on a pause with ripple at the top', () => {
    const c = run([[0, 300], [16, 900], [13, 300], [16, 300], [13.2, 300], [16, 300], [0, 1000], [0, 300]]);
    expect(c.reps).toHaveLength(1);
    expect(c.reps[0].complete).toBe(true);
  });
  it('records a repetition without full return and starts the next one', () => {
    const c = run([[0, 300], [16, 900], [7, 800], [16, 900], [0, 900], [0, 300]]);
    expect(c.reps).toHaveLength(2);
    expect(c.reps[0].incompleteReason).toBe('no_full_return');
    expect(c.reps[1].complete).toBe(true);
  });
  it('discards the repetition in progress when tracking is lost', () => {
    const c = run([[0, 300], [16, 900], [null, 900], [0, 300], [15, 900], [0, 900], [0, 300]]);
    expect(c.reps).toHaveLength(2);
    expect(c.reps[0].discarded).toBe('tracking_lost');
    expect(c.reps[0].complete).toBe(false);
    expect(c.reps[1].complete).toBe(true);
  });
  it('tolerates short dropouts inside a repetition', () => {
    const c = run([[0, 300], [8, 500], [null, 200], [16, 500], [0, 900], [0, 300]]);
    expect(c.reps.filter((r) => r.complete)).toHaveLength(1);
  });
  it('rejects spikes shorter than the minimum repetition time', () => {
    const c = run([[0, 300], [12, 100], [0, 100], [0, 300]]);
    expect(c.reps).toHaveLength(0);
    expect(c.rejectedShort).toBe(1);
  });
  it('handles slow and fast repetitions', () => {
    const slow = run([[0, 300], [15, 4000], [15, 2000], [0, 4000], [0, 300]]);
    expect(slow.reps).toHaveLength(1);
    expect(slow.reps[0].durationMs).toBeGreaterThan(7000);
    const fast = run([[0, 300], [15, 400], [0, 400], [0, 200], [15, 400], [0, 400], [0, 200]]);
    expect(fast.reps).toHaveLength(2);
  });
  it('does not count a repetition still in progress at the end of capture', () => {
    const c = run([[0, 300], [15, 900]]);
    c.flush();
    expect(c.reps).toHaveLength(0);
  });
});
