import type { CameraView, Lang, PoseLandmark, Side, SignalId, SignalUnit } from '@/types';
import { idx, other, toPx, type Pt } from '@/engine/pose/landmarks';
import { angle3, angleBetween, dist, inclinationFromVertical, mid, signedAngle, sub } from './geometry';

/**
 * Signal catalogue. Every signal is an *image-plane estimate* from 2D landmarks.
 * None of them is a clinical goniometric measurement; exercises use the CHANGE
 * relative to a calibrated reference posture. Full definitions, sign
 * conventions and error sources: docs/BIOMECHANICS.md.
 */
export const SIGNALS: Record<SignalId, { unit: SignalUnit; label: { es: string; en: string } }> = {
  ankle_angle: { unit: 'deg', label: { es: 'Ángulo pierna–pie (plano de imagen)', en: 'Shank–foot angle (image plane)' } },
  knee_flexion: { unit: 'deg', label: { es: 'Flexión estimada de rodilla', en: 'Estimated knee flexion' } },
  hip_flexion: { unit: 'deg', label: { es: 'Flexión estimada de cadera', en: 'Estimated hip flexion' } },
  trunk_lean: { unit: 'deg', label: { es: 'Inclinación del tronco', en: 'Trunk lean' } },
  shank_incl: { unit: 'deg', label: { es: 'Inclinación de la pierna (tibia)', en: 'Shank inclination' } },
  heel_rise: { unit: 'pct_shank', label: { es: 'Elevación del talón (% long. de pierna)', en: 'Heel rise (% shank length)' } },
  toe_rise: { unit: 'pct_shank', label: { es: 'Elevación de la punta (% long. de pierna)', en: 'Toe rise (% shank length)' } },
  foot_frontal: { unit: 'deg', label: { es: 'Ángulo frontal pie–pierna (experimental)', en: 'Frontal foot–shank angle (experimental)' } },
  sway_x: { unit: 'pct_leg', label: { es: 'Desplazamiento lateral del tronco (% long. de extremidad)', en: 'Lateral trunk displacement (% leg length)' } },
  hip_height: { unit: 'pct_trunk', label: { es: 'Altura de cadera (% long. de tronco)', en: 'Hip height (% trunk length)' } },
  knee_frontal: { unit: 'pct_leg', label: { es: 'Desviación frontal de rodilla (% long. de extremidad)', en: 'Frontal knee deviation (% leg length)' } },
};

let currentLang: Lang = 'es';
/** Sets the language used by unitLabel() when no explicit language is passed. */
export const setUnitLang = (l: Lang) => { currentLang = l; };
const UNIT: Record<SignalUnit, Record<Lang, string>> = {
  deg: { es: '°', en: '°' }, pct_shank: { es: '% pierna', en: '% shank' },
  pct_leg: { es: '% extremidad', en: '% leg' }, pct_trunk: { es: '% tronco', en: '% trunk' },
};
export const unitLabel = (u: SignalUnit, lang: Lang = currentLang): string => UNIT[u][lang];

export type SignalValues = Partial<Record<SignalId, number | null>>;

export function computeSignals(lms: PoseLandmark[], width: number, height: number, side: Side, view: CameraView, wanted: SignalId[]): SignalValues {
  const p = (j: Parameters<typeof idx>[1], s: Side = side): Pt => toPx(lms[idx(s, j)], width, height);
  const shoulder = p('shoulder'), hip = p('hip'), knee = p('knee'), ankle = p('ankle'), heel = p('heel'), toe = p('toe');
  const shank = dist(knee, ankle);
  const leg = dist(hip, knee) + shank;
  const out: SignalValues = {};
  for (const id of wanted) {
    let v: number | null = null;
    switch (id) {
      case 'ankle_angle':
        // Shank vector (ankle→knee) vs foot vector (heel→toe). ~90° at neutral; decreases with dorsiflexion.
        v = angleBetween(sub(knee, ankle), sub(toe, heel));
        break;
      case 'knee_flexion': { const a = angle3(hip, knee, ankle); v = a === null ? null : 180 - a; break; }
      case 'hip_flexion': { const a = angle3(shoulder, hip, knee); v = a === null ? null : 180 - a; break; }
      case 'trunk_lean':
        v = view === 'frontal'
          ? inclinationFromVertical(mid(hip, p('hip', other(side))), mid(shoulder, p('shoulder', other(side))))
          : inclinationFromVertical(hip, shoulder);
        break;
      case 'shank_incl': v = inclinationFromVertical(ankle, knee); break;
      case 'heel_rise': v = shank > 1e-6 ? ((toe.y - heel.y) / shank) * 100 : null; break;
      case 'toe_rise': v = shank > 1e-6 ? ((heel.y - toe.y) / shank) * 100 : null; break;
      case 'foot_frontal': v = signedAngle(sub(ankle, knee), sub(toe, heel)); break;
      case 'sway_x': {
        const c = mid(mid(shoulder, p('shoulder', other(side))), mid(hip, p('hip', other(side))));
        // Side-normalised: positive = trunk centroid medial to the selected ankle.
        v = leg > 1e-6 ? (((c.x - ankle.x) * (side === 'right' ? 1 : -1)) / leg) * 100 : null;
        break;
      }
      case 'hip_height': {
        // Normalised by trunk length: unlike the leg, it does not foreshorten when the knee flexes toward the camera.
        const trunk = dist(shoulder, hip);
        v = trunk > 1e-6 ? (-hip.y / trunk) * 100 : null;
        break;
      }
      case 'knee_frontal': {
        // Signed perpendicular distance of the knee from the hip→ankle line.
        const d = sub(ankle, hip); const k = sub(knee, hip); const L = Math.hypot(d.x, d.y);
        v = L > 1e-6 && leg > 1e-6 ? ((d.x * k.y - d.y * k.x) / L / leg) * 100 : null;
        break;
      }
    }
    out[id] = v !== null && Number.isFinite(v) ? v : null;
  }
  return out;
}
