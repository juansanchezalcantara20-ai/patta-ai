import type { IntakeProfile } from '@/types';

/**
 * Educational orientation from the intake answers. This is NOT a prescription:
 * it lists catalogue exercises that clinical practice guidelines for lateral ankle
 * sprain commonly include (range of motion, strengthening, functional and balance
 * training; Martin et al. 2021, Vuurberg et al. 2018) so the user can discuss them
 * with their professional. The rules are deliberately conservative and are based
 * on self-reported tolerance, never on elapsed time alone. Experimental — requires
 * review by physiotherapists.
 */
export type OrientationStatus = 'urgent' | 'see_professional' | 'acute' | 'ok';
export interface OrientationGroup { key: 'mobility' | 'strength' | 'functional' | 'balance'; exerciseIds: string[] }
export interface Orientation {
  status: OrientationStatus;
  groups: OrientationGroup[];
  /** Machine-readable reasons, rendered by the UI. */
  reasons: ('red_flags' | 'not_evaluated' | 'acute_window' | 'no_weight_bearing' | 'partial_weight_bearing' | 'pain_limits' | 'full_tolerated')[];
  daysSinceInjury: number | null;
}

export const ORIENTATION_VERSION = '0.1.0';
const MOBILITY = ['ankle_pumps', 'dorsiflexion', 'plantarflexion', 'ankle_circles'];
const STRENGTH = ['resisted_dorsiflexion', 'resisted_plantarflexion', 'resisted_inversion', 'resisted_eversion'];
const FUNCTIONAL = ['heel_raise_bilateral', 'toe_raise', 'step_up', 'step_down'];
const BALANCE = ['balance_double', 'weight_shift', 'balance_single'];

export function daysSince(dateIso: string | null, now = new Date()): number | null {
  if (!dateIso) return null;
  const d = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const n = Math.floor((now.getTime() - d.getTime()) / 86_400_000);
  return n < 0 ? null : n;
}

export function orient(p: IntakeProfile, now = new Date()): Orientation {
  const days = daysSince(p.injuryDate, now);
  const base = { groups: [] as OrientationGroup[], daysSinceInjury: days };
  if (p.redFlags.length > 0) return { ...base, status: 'urgent', reasons: ['red_flags'] };
  if (!p.evaluatedByProfessional) return { ...base, status: 'see_professional', reasons: ['not_evaluated'] };
  if (days !== null && days < 3) return { ...base, status: 'acute', reasons: ['acute_window'] };
  if (p.weightBearing === 'none') return { ...base, status: 'ok', reasons: ['no_weight_bearing'], groups: [{ key: 'mobility', exerciseIds: MOBILITY }] };
  const groups: OrientationGroup[] = [{ key: 'mobility', exerciseIds: MOBILITY }, { key: 'strength', exerciseIds: STRENGTH }];
  if (p.weightBearing === 'partial') return { ...base, status: 'ok', reasons: ['partial_weight_bearing'], groups };
  if (p.painNow !== null && p.painNow > 3) return { ...base, status: 'ok', reasons: ['pain_limits'], groups };
  return { ...base, status: 'ok', reasons: ['full_tolerated'], groups: [...groups, { key: 'functional', exerciseIds: FUNCTIONAL }, { key: 'balance', exerciseIds: BALANCE }] };
}
