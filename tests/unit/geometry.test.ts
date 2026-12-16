import { describe, expect, it } from 'vitest';
import { angle3, angleBetween, inclinationFromVertical, signedAngle } from '@/engine/biomechanics/geometry';
import { computeSignals } from '@/engine/biomechanics/signals';
import { toPx } from '@/engine/pose/landmarks';
import type { PoseLandmark } from '@/types';

describe('geometry: reference angles', () => {
  it('known vector angles', () => {
    expect(angleBetween({ x: 1, y: 0 }, { x: 0, y: 1 })).toBeCloseTo(90, 9);
    expect(angleBetween({ x: 1, y: 0 }, { x: 1, y: 1 })).toBeCloseTo(45, 9);
    expect(angleBetween({ x: 1, y: 0 }, { x: -1, y: 0 })).toBeCloseTo(180, 9);
    expect(angleBetween({ x: 2, y: 0 }, { x: 5, y: 0 })).toBeCloseTo(0, 9);
    expect(angleBetween({ x: 1, y: 0 }, { x: Math.cos(Math.PI / 6), y: Math.sin(Math.PI / 6) })).toBeCloseTo(30, 9);
  });
  it('is stable near 0° and 180° (atan2 formulation)', () => {
    const tiny = 1e-7;
    expect(angleBetween({ x: 1, y: 0 }, { x: 1, y: tiny })!).toBeCloseTo((tiny * 180) / Math.PI, 10);
    expect(angleBetween({ x: 1, y: 0 }, { x: -1, y: tiny })!).toBeCloseTo(180 - (tiny * 180) / Math.PI, 8);
  });
  it('degenerate inputs return null, never a fabricated value', () => {
    expect(angleBetween({ x: 0, y: 0 }, { x: 1, y: 0 })).toBeNull();
    expect(angle3({ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 2 })).toBeNull();
    expect(signedAngle({ x: 0, y: 0 }, { x: 0, y: 0 })).toBeNull();
  });
  it('sign convention: positive = clockwise on screen (y down)', () => {
    expect(signedAngle({ x: 1, y: 0 }, { x: 0, y: 1 })).toBeCloseTo(90, 9);
    expect(signedAngle({ x: 1, y: 0 }, { x: 0, y: -1 })).toBeCloseTo(-90, 9);
  });
  it('three-point angle and inclination', () => {
    expect(angle3({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 })).toBeCloseTo(90, 9);
    expect(inclinationFromVertical({ x: 0, y: 1 }, { x: 0, y: 0 })).toBeCloseTo(0, 9);
    expect(inclinationFromVertical({ x: 0, y: 1 }, { x: 1, y: 0 })).toBeCloseTo(45, 9);
  });
});

describe('coordinate conversion and aspect ratio', () => {
  const lm = (x: number, y: number): PoseLandmark => ({ x, y, z: 0, visibility: 1 });
  it('a true 45° segment measures 45° only after pixel conversion on 9:16 video', () => {
    const W = 720, H = 1280;
    const a = lm(0.5, 0.5), b = lm(0.5 + 100 / W, 0.5 - 100 / H);
    expect(inclinationFromVertical(toPx(a, W, H), toPx(b, W, H))).toBeCloseTo(45, 6);
    // Using normalised coordinates directly would be wrong by >15°:
    const wrong = inclinationFromVertical({ x: a.x, y: a.y }, { x: b.x, y: b.y })!;
    expect(Math.abs(wrong - 45)).toBeGreaterThan(15);
  });
  it('signals are invariant to image aspect ratio for the same physical pose', () => {
    const build = (W: number, H: number) => {
      const px: Record<number, [number, number]> = { 12: [300, 200], 24: [300, 500], 26: [300, 740], 28: [300, 980], 30: [270, 1020], 32: [400, 1020], 11: [310, 200], 23: [310, 500], 25: [310, 740], 27: [310, 980], 29: [280, 1020], 31: [410, 1020] };
      const lms = Array.from({ length: 33 }, (_, i) => (px[i] ? lm(px[i][0] / W, px[i][1] / H) : lm(0.5, 0.5)));
      return computeSignals(lms, W, H, 'right', 'sagittal', ['ankle_angle', 'knee_flexion', 'shank_incl', 'heel_rise']);
    };
    const p = build(720, 1280), l = build(1920, 1280);
    expect(p.ankle_angle).toBeCloseTo(l.ankle_angle!, 6);
    expect(p.ankle_angle).toBeCloseTo(90, 6);
    expect(p.knee_flexion).toBeCloseTo(0, 6);
    expect(p.shank_incl).toBeCloseTo(0, 6);
    expect(p.heel_rise).toBeCloseTo(0, 6);
  });
});
