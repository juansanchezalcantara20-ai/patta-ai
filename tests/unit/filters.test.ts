import { describe, expect, it } from 'vitest';
import { cv, EmaFilter, mean, median, OneEuroFilter, sd } from '@/engine/pose/filters';

const rms = (xs: number[]) => Math.sqrt(mean(xs.map((x) => x * x)));
function rng(seed: number) { let a = seed; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296 - 0.5; }; }

describe('filters', () => {
  it('One Euro reduces jitter on a static signal', () => {
    const r = rng(1), f = new OneEuroFilter(1.5, 0.05);
    const raw: number[] = [], out: number[] = [];
    for (let i = 0; i < 300; i++) { const v = 10 + r() * 2; raw.push(v - 10); out.push(f.filter(v, i * 33.3) - 10); }
    expect(rms(out.slice(30))).toBeLessThan(rms(raw.slice(30)) * 0.5);
  });
  it('One Euro tracks a 0.5 Hz, 20° movement with small peak attenuation', () => {
    const f = new OneEuroFilter(1.5, 0.05);
    let peak = 0;
    for (let i = 0; i < 300; i++) { const t = i / 30; peak = Math.max(peak, f.filter(20 * Math.sin(2 * Math.PI * 0.5 * t), t * 1000)); }
    expect(peak).toBeGreaterThan(18.5); // < 7.5 % attenuation, documented in BIOMECHANICS.md
  });
  it('EMA with heavy smoothing attenuates the same movement more (documented trade-off)', () => {
    const f = new EmaFilter(0.1);
    let peak = 0;
    for (let i = 0; i < 300; i++) { const t = i / 30; peak = Math.max(peak, f.filter(20 * Math.sin(2 * Math.PI * 0.5 * t))); }
    expect(peak).toBeLessThan(18.5);
  });
  it('statistics helpers', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(sd([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 3);
    expect(cv([10, 10, 10])).toBe(0);
    expect(cv([5])).toBeNull();
  });
});
