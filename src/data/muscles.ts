import type { L10n } from '@/types';

/** Educational anatomy. "Associated" means anatomically related to the movement,
 *  never "measured as active": a camera cannot measure muscle activation. */
export interface Muscle { id: string; name: L10n; role: L10n; color: string; kind: 'muscle' | 'tendon' | 'ligament' | 'joint' }

export const MUSCLES: Muscle[] = [
  { id: 'tibialis_anterior', kind: 'muscle', color: '#14b8a6', name: { es: 'Tibial anterior', en: 'Tibialis anterior' }, role: { es: 'Dorsiflexión e inversión del pie.', en: 'Dorsiflexion and inversion of the foot.' } },
  { id: 'extensors', kind: 'muscle', color: '#38bdf8', name: { es: 'Extensores largos de los dedos y del hallux', en: 'Extensor digitorum / hallucis longus' }, role: { es: 'Asisten la dorsiflexión.', en: 'Assist dorsiflexion.' } },
  { id: 'gastrocnemius', kind: 'muscle', color: '#f59e0b', name: { es: 'Gastrocnemio', en: 'Gastrocnemius' }, role: { es: 'Flexión plantar; cruza también la rodilla.', en: 'Plantarflexion; also crosses the knee.' } },
  { id: 'soleus', kind: 'muscle', color: '#fb7185', name: { es: 'Sóleo', en: 'Soleus' }, role: { es: 'Flexión plantar, sobre todo con rodilla flexionada.', en: 'Plantarflexion, especially with the knee flexed.' } },
  { id: 'fibularis', kind: 'muscle', color: '#a78bfa', name: { es: 'Fibulares (peroneos) largo y corto', en: 'Fibularis (peroneus) longus & brevis' }, role: { es: 'Eversión; contribuyen al control lateral del tobillo.', en: 'Eversion; contribute to lateral ankle control.' } },
  { id: 'tibialis_posterior', kind: 'muscle', color: '#f472b6', name: { es: 'Tibial posterior', en: 'Tibialis posterior' }, role: { es: 'Inversión y soporte del arco; asiste la flexión plantar.', en: 'Inversion and arch support; assists plantarflexion.' } },
  { id: 'quadriceps', kind: 'muscle', color: '#60a5fa', name: { es: 'Cuádriceps', en: 'Quadriceps' }, role: { es: 'Extensión de rodilla en subidas y descensos de step.', en: 'Knee extension in step-ups and step-downs.' } },
  { id: 'gluteals', kind: 'muscle', color: '#34d399', name: { es: 'Glúteos', en: 'Gluteals' }, role: { es: 'Extensión y control lateral de cadera.', en: 'Hip extension and lateral hip control.' } },
  { id: 'achilles', kind: 'tendon', color: '#e2e8f0', name: { es: 'Tendón calcáneo (de Aquiles)', en: 'Calcaneal (Achilles) tendon' }, role: { es: 'Une gastrocnemio y sóleo con el calcáneo.', en: 'Connects gastrocnemius and soleus to the calcaneus.' } },
  { id: 'lateral_ligaments', kind: 'ligament', color: '#fde047', name: { es: 'Ligamentos laterales (LTFA, LCF, LTFP)', en: 'Lateral ligaments (ATFL, CFL, PTFL)' }, role: { es: 'Estructuras habitualmente afectadas en el esguince lateral. No son visibles ni medibles con cámara.', en: 'Structures usually involved in lateral sprains. Not visible or measurable by camera.' } },
  { id: 'talocrural', kind: 'joint', color: '#94a3b8', name: { es: 'Articulación talocrural', en: 'Talocrural joint' }, role: { es: 'Dorsiflexión y flexión plantar.', en: 'Dorsiflexion and plantarflexion.' } },
  { id: 'subtalar', kind: 'joint', color: '#94a3b8', name: { es: 'Articulación subtalar', en: 'Subtalar joint' }, role: { es: 'Inversión y eversión.', en: 'Inversion and eversion.' } },
];
export const muscleById = (id: string) => MUSCLES.find((m) => m.id === id);
