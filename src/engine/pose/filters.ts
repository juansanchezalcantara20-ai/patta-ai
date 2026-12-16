/**
 * Temporal filters. Trade-offs are documented in docs/BIOMECHANICS.md §Filters.
 *  - One Euro (Casiez et al. 2012): adaptive cut-off → low jitter when still,
 *    low lag when moving. Slightly attenuates peaks of very fast reversals.
 *  - EMA: trivial and predictable, but a single alpha means either visible
 *    jitter or systematic lag and peak under-estimation.
 */
export interface ScalarFilter { filter(value: number, tMs: number): number; reset(): void }

class LowPass {
  private y: number | null = null;
  step(x: number, alpha: number): number {
    this.y = this.y === null ? x : alpha * x + (1 - alpha) * this.y;
    return this.y;
  }
  last(): number | null { return this.y; }
  reset() { this.y = null; }
}

const alphaFor = (cutoffHz: number, dtS: number) => {
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / dtS);
};

export class OneEuroFilter implements ScalarFilter {
  private x = new LowPass();
  private dx = new LowPass();
  private lastT: number | null = null;
  constructor(private minCutoff = 1.5, private beta = 0.05, private dCutoff = 1.0) {}
  filter(value: number, tMs: number): number {
    if (this.lastT === null || tMs <= this.lastT) {
      this.lastT = tMs;
      this.dx.step(0, 1);
      return this.x.step(value, 1);
    }
    const dt = (tMs - this.lastT) / 1000;
    this.lastT = tMs;
    const prev = this.x.last() ?? value;
    const edx = this.dx.step((value - prev) / dt, alphaFor(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    return this.x.step(value, alphaFor(cutoff, dt));
  }
  reset() { this.x.reset(); this.dx.reset(); this.lastT = null; }
}

export class EmaFilter implements ScalarFilter {
  private lp = new LowPass();
  constructor(private alpha = 0.4) {}
  filter(value: number): number { return this.lp.step(value, this.alpha); }
  reset() { this.lp.reset(); }
}

export class PassThrough implements ScalarFilter {
  filter(value: number): number { return value; }
  reset() { /* stateless */ }
}

export interface FilterConfig { type: 'one_euro' | 'ema' | 'none'; minCutoff: number; beta: number }
export const DEFAULT_FILTER: FilterConfig = { type: 'one_euro', minCutoff: 1.5, beta: 0.05 };

export function makeFilter(cfg: FilterConfig): ScalarFilter {
  if (cfg.type === 'one_euro') return new OneEuroFilter(cfg.minCutoff, cfg.beta);
  if (cfg.type === 'ema') return new EmaFilter(Math.min(1, Math.max(0.05, cfg.minCutoff / 5)));
  return new PassThrough();
}

export const median = (xs: number[]): number => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
export const sd = (xs: number[]): number => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};
/** Coefficient of variation (sd / |mean|); null when undefined. */
export const cv = (xs: number[]): number | null => {
  if (xs.length < 2) return null;
  const m = mean(xs);
  return Math.abs(m) < 1e-9 ? null : sd(xs) / Math.abs(m);
};
