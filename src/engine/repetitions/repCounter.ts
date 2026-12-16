import type { Repetition } from '@/types';

export interface RepConfig {
  startThreshold: number;
  minAmplitude: number;
  hysteresis: number;
  minRepMs: number;
  /** Tracking gap that invalidates the repetition in progress. */
  maxGapMs: number;
}

export type RepPhase = 'idle' | 'out' | 'return';
type Sample = { t: number; v: number; c: number };
export type RepCore = Omit<Repetition, 'compensations'>;

/**
 * Configurable finite-state machine: idle → out → return → idle.
 * Input is the primary signal relative to the calibrated baseline, already
 * multiplied by the exercise direction (so "movement" is always positive).
 *
 *  idle   --v ≥ start-------------------------------> out
 *  out    --v ≤ peak − hysteresis-------------------> return   (turn point = peak)
 *  return --v ≤ end (= start/2)---------------------> idle     (rep recorded)
 *  return --re-ascends after dropping ≥40% of peak--> out      (rep recorded: no_full_return)
 *  return --small ripple (drop <40%)-----------------> out      (same rep continues: pause/ripple)
 *  any    --tracking gap > maxGapMs-----------------> idle     (rep discarded: tracking_lost)
 */
export class RepCounter {
  phase: RepPhase = 'idle';
  reps: RepCore[] = [];
  rejectedShort = 0;
  private samples: Sample[] = [];
  private peak = -Infinity;
  private peakT = 0;
  private trough = Infinity;
  private troughT = 0;
  private lastBelow: Sample | null = null;
  private lastValidT: number | null = null;

  constructor(private cfg: RepConfig) {}

  private get endThreshold() { return this.cfg.startThreshold * 0.5; }

  push(t: number, v: number | null, c = 1): RepCore | null {
    if (v === null || !Number.isFinite(v)) {
      if (this.phase !== 'idle' && this.lastValidT !== null && t - this.lastValidT > this.cfg.maxGapMs) {
        return this.finish(this.lastValidT, null, 'tracking_lost');
      }
      return null;
    }
    const gap = this.lastValidT === null ? 0 : t - this.lastValidT;
    this.lastValidT = t;
    if (this.phase !== 'idle' && gap > this.cfg.maxGapMs) {
      const r = this.finish(t - gap, null, 'tracking_lost');
      this.lastBelow = v < this.cfg.startThreshold ? { t, v, c } : null;
      return r;
    }
    const s = { t, v, c };
    switch (this.phase) {
      case 'idle':
        if (v >= this.cfg.startThreshold) {
          this.phase = 'out';
          this.samples = this.lastBelow ? [this.lastBelow, s] : [s];
          this.peak = v; this.peakT = t;
        } else this.lastBelow = s;
        return null;
      case 'out':
        this.samples.push(s);
        if (v > this.peak) { this.peak = v; this.peakT = t; }
        if (v <= this.endThreshold) return this.finish(t, null, null);
        if (v <= this.peak - this.cfg.hysteresis) { this.phase = 'return'; this.trough = v; this.troughT = t; }
        return null;
      case 'return':
        this.samples.push(s);
        if (v < this.trough) { this.trough = v; this.troughT = t; }
        if (v <= this.endThreshold) return this.finish(t, null, null);
        if (v >= this.trough + this.cfg.hysteresis) {
          const dropped = this.peak - this.trough;
          if (dropped >= 0.4 * this.peak && dropped >= 2 * this.cfg.hysteresis) {
            // A new repetition started without returning to the reference posture.
            const tail = this.samples.filter((x) => x.t >= this.troughT);
            const r = this.finish(this.troughT, 'no_full_return', null);
            this.phase = 'out'; this.samples = tail;
            this.peak = v; this.peakT = t;
            return r;
          }
          this.phase = 'out'; // ripple around the turn point: same repetition
          if (v > this.peak) { this.peak = v; this.peakT = t; }
        }
        return null;
    }
  }

  /** Call at end of capture: a repetition still in progress is NOT counted. */
  flush(): void { this.phase = 'idle'; this.samples = []; }

  private finish(endT: number, reason: Repetition['incompleteReason'], discarded: Repetition['discarded']): RepCore | null {
    const samples = this.samples.filter((x) => x.t <= endT);
    this.phase = 'idle'; this.samples = []; this.lastBelow = null;
    const peak = this.peak; const peakT = this.peakT;
    this.peak = -Infinity; this.trough = Infinity;
    if (!samples.length) return null;
    const startT = samples[0].t;
    const durationMs = endT - startT;
    if (!discarded && durationMs < this.cfg.minRepMs) { this.rejectedShort++; return null; }
    let vmin = Infinity, vmax = -Infinity, hold = 0, pv = 0, csum = 0;
    for (let i = 0; i < samples.length; i++) {
      const x = samples[i];
      vmin = Math.min(vmin, x.v); vmax = Math.max(vmax, x.v); csum += x.c;
      if (i > 0) {
        const dt = x.t - samples[i - 1].t;
        if (x.v >= peak - this.cfg.hysteresis && samples[i - 1].v >= peak - this.cfg.hysteresis) hold += dt;
        if (dt > 0) pv = Math.max(pv, Math.abs((x.v - samples[i - 1].v) / dt) * 1000);
      }
    }
    let incompleteReason = reason;
    if (!incompleteReason && peak < this.cfg.minAmplitude) incompleteReason = 'low_amplitude';
    const rep: RepCore = {
      index: this.reps.length + 1,
      startT, peakT, endT, durationMs,
      outMs: peakT - startT, returnMs: endT - peakT, holdMs: hold,
      amplitude: peak, rom: vmax - vmin, peakVelocity: pv,
      complete: !discarded && !incompleteReason,
      incompleteReason: discarded ? null : incompleteReason,
      discarded, meanConfidence: csum / samples.length,
    };
    this.reps.push(rep);
    return rep;
  }
}
