import { describe, expect, it } from 'vitest';
import { exerciseById } from '@/data/exercises';
import { generateSynthetic } from '@/engine/pose/synthetic';
import { analyzeFrames, composeSession } from '@/engine/session/build';
import { adherence, bilateral, comparable, trend } from '@/engine/analytics/analytics';
import { repsCsv, sessionsCsv, sessionsJson } from '@/services/export';
import { selectSubject } from '@/engine/pose/provider';
import type { Session, Side } from '@/types';

const mk = (id: string, side: Side, source: Session['source'] = 'demo'): Session => {
  const ex = exerciseById(id)!;
  const f = generateSynthetic({ script: ex.synth, side }).frames;
  return composeSession({ exercise: ex, side, source, params: ex.defaults, result: analyzeFrames(f, ex, side, ex.defaults), synthetic: source === 'demo' });
};

describe('analytics governance', () => {
  const a = mk('dorsiflexion', 'right'), b = mk('dorsiflexion', 'right'), c = mk('dorsiflexion', 'left'), d = mk('plantarflexion', 'right');
  it('only compares like with like', () => {
    expect(comparable(a, b).ok).toBe(true);
    expect(comparable(a, c).reasons).toContain('side');
    expect(comparable(a, d).reasons).toContain('exercise');
    expect(comparable(a, { ...b, metricsVersion: '0.9.0' }).reasons).toContain('metrics_version');
    expect(comparable(a, { ...b, synthetic: false, source: 'camera' }).reasons).toContain('synthetic');
  });
  it('trend hides values of non-comparable sessions instead of plotting them', () => {
    const t = trend([{ ...a, metricsVersion: '0.9.0' }, b]);
    expect(t[0].rom).toBeNull();
    expect(t[1].rom).not.toBeNull();
  });
  it('adherence ignores synthetic demo sessions', () => {
    expect(adherence([a, b], null).sessions).toBe(0);
    const real = { ...a, synthetic: false, source: 'camera' as const };
    const ad = adherence([real], { schemaVersion: 1, professionalConfirmed: true, professionalName: '', updatedAt: '', items: [{ exerciseId: 'dorsiflexion', side: 'right', params: {}, weeklyFrequency: 3, note: '' }] });
    expect(ad.sessions).toBe(1);
    expect(ad.plan[0]).toMatchObject({ target: 3, done: 1 });
  });
  it('bilateral pair needs both sides', () => {
    expect(bilateral([a], 'dorsiflexion')).toBeNull();
    expect(bilateral([a, c], 'dorsiflexion')).not.toBeNull();
  });
});

describe('exports', () => {
  const s = mk('heel_raise_bilateral', 'left');
  it('CSV has one row per repetition plus header, with provenance', () => {
    const lines = repsCsv([s]).trim().split('\n');
    expect(lines).toHaveLength(s.reps.length + 1);
    expect(lines[0]).toContain('metrics_version');
    expect(lines[1]).toContain(s.id);
    expect(sessionsCsv([s]).trim().split('\n')).toHaveLength(2);
  });
  it('JSON export can strip personal notes and pose data', () => {
    const j = JSON.parse(sessionsJson([{ ...s, therapistNote: 'private', pain: { ...s.pain, notes: 'private' } }], { includeSeries: false, includePose: true, removePersonal: true }));
    expect(j.sessions[0].therapistNote).toBe('');
    expect(j.sessions[0].pain.notes).toBe('');
    expect(j.sessions[0].poseTrack).toBeNull();
    expect(j.sessions[0].series).toBeNull();
  });
});

describe('multi-person subject selection', () => {
  const person = (cx: number, scale: number) => Array.from({ length: 33 }, (_, i) => ({ x: cx + ((i % 5) - 2) * 0.02 * scale, y: 0.5 + ((i % 7) - 3) * 0.05 * scale, z: 0, visibility: 1 }));
  it('starts with the largest person and then stays with the same subject', () => {
    const big = person(0.3, 2), small = person(0.7, 1);
    const first = selectSubject([small, big], null)!;
    expect(first.pose).toBe(big);
    const next = selectSubject([person(0.72, 3), person(0.31, 1.8)], first.centre)!;
    expect(next.centre.x).toBeLessThan(0.5);
    expect(selectSubject([], first.centre)).toBeNull();
  });
});
