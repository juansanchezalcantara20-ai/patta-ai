import { describe, expect, it } from 'vitest';
import { parseReport } from '@/engine/intake/reportParser';
import { orient } from '@/engine/intake/orientation';
import { EXERCISES } from '@/data/exercises';
import type { IntakeProfile } from '@/types';

const ids = (t: string) => parseReport(t).mentions.map((m) => m.exerciseId).sort();
const base: IntakeProfile = { schemaVersion: 1, updatedAt: '', injuryDate: '2026-09-10', side: 'right', evaluatedByProfessional: true, inTherapy: true, therapySessions: 8, weightBearing: 'full', painNow: 2, redFlags: [] };
const NOW = new Date('2026-12-17T12:00:00');

describe('report parser (on-device keyword reader)', () => {
  it('finds catalogue exercises in a Spanish prescription', () => {
    const r = parseReport('Dx: esguince de tobillo derecho grado II. Indicaciones: 10 sesiones de terapia física.\n- Dorsiflexión y flexión plantar activas, 3 series.\n- Eversión con banda elástica.\n- Elevación de talones bilateral.\n- Equilibrio unipodal 30 segundos.\n- Subida al step.');
    expect(r.mentions.map((m) => m.exerciseId).sort()).toEqual(['balance_single', 'dorsiflexion', 'heel_raise_bilateral', 'plantarflexion', 'resisted_eversion', 'step_up'].sort());
    expect(r.sessionsPrescribed).toBe(10);
  });
  it('works in English and separates resisted from active', () => {
    expect(ids('Resisted dorsiflexion with band. Single leg heel raise. Ankle pumps.')).toEqual(['ankle_pumps', 'heel_raise_single', 'resisted_dorsiflexion']);
  });
  it('flags a mention that carries a restriction instead of proposing it', () => {
    const r = parseReport('Evitar inversión forzada durante 3 semanas. Realizar bombeo de tobillo.');
    expect(r.mentions.find((m) => m.exerciseId === 'inversion')?.restricted).toBe(true);
    expect(r.mentions.find((m) => m.exerciseId === 'ankle_pumps')?.restricted).toBe(false);
    expect(r.cautions.length).toBeGreaterThan(0);
  });
  it('quotes precaution sentences and never invents exercises', () => {
    const r = parseReport('Paciente con dolor lateral. Se indica reposo relativo y uso de tobillera. Control en 2 semanas con resonancia.');
    expect(r.mentions).toEqual([]);
    expect(r.cautions).toHaveLength(2);
  });
  it('only returns ids that exist in the catalogue', () => {
    const all = new Set(EXERCISES.map((e) => e.id));
    const r = parseReport('dorsiflexion flexion plantar inversion eversion bombeo circulos de tobillo rodilla a la pared. banda dorsiflexion. banda flexion plantar. banda inversion. banda eversion. elevacion de talones. elevacion de talones unipodal. elevacion de puntas. subir step. bajar step. step lateral. equilibrio. equilibrio unipodal. transferencia de peso. alcances.');
    expect(r.mentions.length).toBe(21);
    r.mentions.forEach((m) => expect(all.has(m.exerciseId)).toBe(true));
  });
  it('handles empty or irrelevant text', () => {
    expect(parseReport('').mentions).toEqual([]);
    expect(parseReport('Hemograma normal. Glucosa 90.').mentions).toEqual([]);
  });
});

describe('orientation rules (conservative, not a prescription)', () => {
  it('shows nothing when a red flag is ticked', () => {
    const o = orient({ ...base, redFlags: ['numb_cold'] }, NOW);
    expect(o.status).toBe('urgent'); expect(o.groups).toEqual([]);
  });
  it('shows nothing without a professional assessment', () => {
    const o = orient({ ...base, evaluatedByProfessional: false }, NOW);
    expect(o.status).toBe('see_professional'); expect(o.groups).toEqual([]);
  });
  it('shows nothing in the first 3 days', () => {
    expect(orient({ ...base, injuryDate: '2026-12-16' }, NOW).status).toBe('acute');
  });
  it('non-weight-bearing → mobility only', () => {
    expect(orient({ ...base, weightBearing: 'none' }, NOW).groups.map((g) => g.key)).toEqual(['mobility']);
  });
  it('partial weight bearing or pain > 3 → no standing or balance exercises', () => {
    expect(orient({ ...base, weightBearing: 'partial' }, NOW).groups.map((g) => g.key)).toEqual(['mobility', 'strength']);
    expect(orient({ ...base, painNow: 6 }, NOW).groups.map((g) => g.key)).toEqual(['mobility', 'strength']);
  });
  it('full weight bearing with low pain → four groups; time and session count never unlock anything by themselves', () => {
    expect(orient(base, NOW).groups.map((g) => g.key)).toEqual(['mobility', 'strength', 'functional', 'balance']);
    const long = { ...base, injuryDate: '2025-01-01', therapySessions: 60, weightBearing: 'none' as const };
    expect(orient(long, NOW).groups.map((g) => g.key)).toEqual(['mobility']);
  });
  it('only suggests ids that exist in the catalogue', () => {
    const all = new Set(EXERCISES.map((e) => e.id));
    orient(base, NOW).groups.flatMap((g) => g.exerciseIds).forEach((id) => expect(all.has(id)).toBe(true));
  });
});
