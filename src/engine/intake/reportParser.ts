/**
 * On-device, rule-based reader for a medical / physiotherapy report.
 *
 * It does NOT interpret the report clinically. It only finds (a) exercises of the
 * catalogue that the document mentions and (b) sentences that look like
 * indications or precautions, and quotes them back so the user can check them
 * against the original and with their professional. No text leaves the device.
 */
export interface ReportMention {
  exerciseId: string;
  /** Sentence of the report where the exercise was found (trimmed). */
  snippet: string;
  /** True when the sentence contains a negation / restriction ("evitar", "no", "suspender"…). */
  restricted: boolean;
}
export interface ReportFindings {
  mentions: ReportMention[];
  /** Sentences that look like precautions, restrictions or follow-up indications. */
  cautions: string[];
  /** Number of prescribed therapy sessions, if stated ("10 sesiones"). */
  sessionsPrescribed: number | null;
  /** Characters of readable text analysed. */
  textLength: number;
}

export const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const BAND = /\b(banda|bandas|liga|ligas|theraband|thera-band|elastic[oa]s?|resistid[oa]s?|resistencia|contra resistencia|resisted|resistance|band)\b/;
const SINGLE = /\b(unilateral|unipodal|monopodal|una pierna|un pie|un solo pie|single|one leg)\b/;
const NEG = /\b(no|evitar|evite|sin|suspender|suspenda|contraindicad[oa]s?|prohibid[oa]s?|restringir|avoid|not|without)\b/;
const CAUTION = /\b(reposo|no apoyar|sin apoyo|descarga|carga parcial|inmoviliza\w*|ferula|bota|walker|muletas|tobillera|evitar|evite|contraindic\w*|suspender|cirugia|quirurgic\w*|rotura|ruptura|fractura|resonancia|control en|reevalua\w*|dolor intenso|rest|non[- ]weight|partial weight|crutches|brace|avoid|surgery|tear|fracture)\b/;

/** Order matters: more specific rules first; `also` adds a condition on the same sentence. */
const RULES: { id: string; re: RegExp; also?: RegExp; not?: RegExp }[] = [
  { id: 'resisted_dorsiflexion', re: /dorsiflex|flexion dorsal|dorsal flexion/, also: BAND },
  { id: 'resisted_plantarflexion', re: /flexion plantar|plantiflex|plantarflex|plantar flexion/, also: BAND },
  { id: 'resisted_inversion', re: /\binversion/, also: BAND },
  { id: 'resisted_eversion', re: /\beversion/, also: BAND },
  { id: 'dorsiflexion', re: /dorsiflex|flexion dorsal|dorsal flexion/, not: BAND },
  { id: 'plantarflexion', re: /flexion plantar|plantiflex|plantarflex|plantar flexion/, not: BAND },
  { id: 'inversion', re: /\binversion/, not: BAND },
  { id: 'eversion', re: /\beversion/, not: BAND },
  { id: 'ankle_pumps', re: /bombeo|ankle pump/ },
  { id: 'ankle_circles', re: /circulos? (de|con el) tobillo|circunduccion|ankle circle|alfabeto|alphabet/ },
  { id: 'knee_to_wall', re: /rodilla (a|hacia|contra) la pared|knee[- ]to[- ]wall|weight[- ]bearing lunge/ },
  { id: 'heel_raise_single', re: /elevaci(on|ones) de talon(es)?|puntillas|heel raise|calf raise/, also: SINGLE },
  { id: 'heel_raise_bilateral', re: /elevaci(on|ones) de talon(es)?|puntillas|heel raise|calf raise/, not: SINGLE },
  { id: 'toe_raise', re: /elevaci(on|ones) de puntas?|toe raise/ },
  { id: 'lateral_step_up', re: /\bstep\b|escalon|peldano|grada/, also: /lateral/ },
  { id: 'step_down', re: /\bstep\b|escalon|peldano|grada/, also: /descenso|bajada|bajar|step[- ]down/, not: /lateral/ },
  { id: 'step_up', re: /\bstep\b|escalon|peldano|grada/, also: /subida|subir|ascenso|step[- ]up/, not: /lateral/ },
  { id: 'balance_single', re: /equilibrio|balance|propiocep/, also: SINGLE },
  { id: 'balance_double', re: /equilibrio|balance|propiocep/, not: SINGLE },
  { id: 'weight_shift', re: /transferencia(s)? de peso|cambio(s)? de peso|weight shift/ },
  { id: 'reach', re: /alcance(s)?|star excursion|sebt|y[- ]balance/ },
];

const clip = (s: string, n = 220) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function parseReport(text: string): ReportFindings {
  const sentences = text.replace(/\r/g, '').split(/(?<=[.;:!?])\s+|\n+|•|·|\u2022/).map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s.length > 3);
  const mentions: ReportMention[] = [];
  const cautions: string[] = [];
  let sessionsPrescribed: number | null = null;
  for (const raw of sentences) {
    const s = normalize(raw);
    const m = s.match(/(\d{1,2})\s*(sesiones|sessions)/);
    if (m && sessionsPrescribed === null) sessionsPrescribed = Number(m[1]);
    if (CAUTION.test(s) && cautions.length < 10 && !cautions.includes(clip(raw))) cautions.push(clip(raw));
    for (const r of RULES) {
      if (!r.re.test(s)) continue;
      if (r.also && !r.also.test(s)) continue;
      if (r.not && r.not.test(s)) continue;
      const restricted = NEG.test(s);
      const prev = mentions.find((x) => x.exerciseId === r.id);
      if (!prev) mentions.push({ exerciseId: r.id, snippet: clip(raw), restricted });
      else if (restricted && !prev.restricted) { prev.restricted = true; prev.snippet = clip(raw); }
    }
  }
  return { mentions, cautions, sessionsPrescribed, textLength: text.trim().length };
}
