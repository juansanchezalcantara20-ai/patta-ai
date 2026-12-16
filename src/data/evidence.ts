import type { L10n } from '@/types';

/** Evidence matrix: what the literature supports vs. what this app can and cannot claim. */
export interface EvidenceRow { topic: L10n; exercises: string; indicators: string; sources: string[]; supports: L10n; limitation: L10n }

export const EVIDENCE: EvidenceRow[] = [
  { topic: { es: 'Ejercicio terapéutico tras esguince lateral', en: 'Therapeutic exercise after lateral sprain' }, exercises: 'all', indicators: 'adherence, reps, sets', sources: ['martin2021', 'vuurberg2018', 'doherty2017', 'bleakley2010'],
    supports: { es: 'Las guías recomiendan rehabilitación con ejercicio, preferentemente supervisada, y movilización funcional temprana.', en: 'Guidelines recommend exercise-based rehabilitation, preferably supervised, and early functional mobilisation.' },
    limitation: { es: 'La app registra la práctica; no selecciona, dosifica ni progresa ejercicios.', en: 'The app logs practice; it does not select, dose or progress exercises.' } },
  { topic: { es: 'Dorsiflexión en carga (rodilla a la pared)', en: 'Weight-bearing dorsiflexion (knee-to-wall)' }, exercises: 'knee_to_wall', indicators: 'shank_incl', sources: ['bennell1998', 'konor2012'],
    supports: { es: 'La estocada en carga medida con cinta o inclinómetro tiene alta fiabilidad intra e interevaluador.', en: 'The weight-bearing lunge measured with tape or inclinometer shows high intra- and inter-rater reliability.' },
    limitation: { es: 'Esa fiabilidad corresponde a instrumentos clínicos, no a esta estimación por cámara, que no ha sido comparada con ellos.', en: 'That reliability belongs to clinical instruments, not to this camera estimate, which has not been compared against them.' } },
  { topic: { es: 'Equilibrio y control postural', en: 'Balance and postural control' }, exercises: 'balance_double, balance_single, weight_shift, reach', indicators: 'hold time, sway_x', sources: ['guo2024', 'hertel2019', 'gribble2012', 'doherty2017'],
    supports: { es: 'El entrenamiento de equilibrio se asocia con mejor función y equilibrio dinámico en inestabilidad crónica; SEBT es una prueba fiable de control postural dinámico.', en: 'Balance training is associated with better function and dynamic balance in chronic instability; SEBT is a reliable dynamic postural-control test.' },
    limitation: { es: 'La oscilación visual del tronco no equivale al centro de presiones; la distancia de alcance del SEBT no se mide.', en: 'Visual trunk sway is not centre of pressure; SEBT reach distance is not measured.' } },
  { topic: { es: 'Fortalecimiento y entrenamiento neuromuscular', en: 'Strengthening and neuromuscular training' }, exercises: 'resisted_*, heel_raise_*, toe_raise, step_*', indicators: 'reps, amplitude, tempo, consistency', sources: ['martin2021', 'doherty2017', 'su2024', 'smith2021'],
    supports: { es: 'Fuerza y control sensoriomotor forman parte de los dominios evaluados y entrenados tras el esguince.', en: 'Strength and sensorimotor control are among the domains assessed and trained after a sprain.' },
    limitation: { es: 'La cámara no mide fuerza, carga, resistencia de la banda ni activación muscular.', en: 'A camera measures no force, load, band resistance or muscle activation.' } },
  { topic: { es: 'Pose estimation monocular para cinemática 2D', en: 'Monocular pose estimation for 2D kinematics' }, exercises: 'all measured', indicators: 'all angular signals', sources: ['stenum2021', 'wade2022', 'lafayette2023', 'bazarevsky2020'],
    supports: { es: 'Con vista sagital, estudios con otros modelos informan errores medios de varios grados (p. ej. 7,4° en tobillo con OpenPose durante la marcha).', en: 'In sagittal view, studies with other models report mean errors of several degrees (e.g. 7.4° at the ankle with OpenPose during gait).' },
    limitation: { es: 'Los ángulos articulares sin marcadores aún no alcanzan precisión clínica; el tobillo y el pie son las zonas más débiles. Por eso se informan cambios relativos y calidad de captura.', en: 'Markerless joint angles do not yet reach clinical accuracy; ankle and foot are the weakest regions. Hence relative changes and capture quality are reported.' } },
  { topic: { es: 'Convenciones articulares', en: 'Joint conventions' }, exercises: 'all measured', indicators: 'angle definitions', sources: ['wu2002'],
    supports: { es: 'La ISB define sistemas de coordenadas articulares 3D para informar el movimiento.', en: 'The ISB defines 3D joint coordinate systems for reporting motion.' },
    limitation: { es: 'Las señales de la app son ángulos geométricos 2D en el plano de imagen, no ángulos ISB.', en: 'The app\'s signals are 2D geometric image-plane angles, not ISB angles.' } },
  { topic: { es: 'Inversión / eversión', en: 'Inversion / eversion' }, exercises: 'inversion, eversion, resisted_inversion, resisted_eversion', indicators: 'foot_frontal (experimental)', sources: ['hertel2019', 'martin2021'],
    supports: { es: 'El control de eversores e inversores es relevante en la inestabilidad lateral.', en: 'Evertor and invertor control is relevant in lateral instability.' },
    limitation: { es: 'El movimiento del retropié no es medible de forma fiable con 33 landmarks corporales: se mantiene experimental con registro manual recomendado.', en: 'Rearfoot motion is not reliably measurable with 33 body landmarks: kept experimental, manual logging recommended.' } },
  { topic: { es: 'Filtrado temporal', en: 'Temporal filtering' }, exercises: 'all measured', indicators: 'filtered vs raw signal', sources: ['casiez2012'],
    supports: { es: 'El filtro 1€ reduce la vibración a baja velocidad con poco retraso a alta velocidad.', en: 'The 1€ filter reduces jitter at low speed with little lag at high speed.' },
    limitation: { es: 'Todo filtro atenúa algo los picos; se conservan los datos originales junto a los filtrados.', en: 'Every filter attenuates peaks somewhat; raw data are kept alongside filtered data.' } },
];
