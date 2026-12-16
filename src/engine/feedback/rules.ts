import type { ExerciseDefinition, ExerciseParams, MovementObservation, PainLog, QualityAssessment, Repetition, SessionMetrics, Calibration } from '@/types';
import { unitLabel } from '@/engine/biomechanics/signals';

/**
 * Explainable, rule-based feedback. Every observation carries the metric, rule,
 * threshold, evidence and confidence it was derived from. Rules only DESCRIBE
 * what was measured against configured goals: they never tell the user to push
 * range, load, speed or to continue through pain. No generative model involved.
 */
export const FEEDBACK_RULES = {
  tempoFastRatio: 0.75,
  romCvReview: 0.2,
  tempoCvReview: 0.25,
  painStop: 7,
  painIncrease: 2,
} as const;

const f1 = (v: number) => (Math.round(v * 10) / 10).toString();

export function generateObservations(input: {
  exercise: ExerciseDefinition; params: ExerciseParams; metrics: SessionMetrics; quality: QualityAssessment;
  reps: Repetition[]; calibration: Calibration | null; pain: PainLog;
}): MovementObservation[] {
  const { exercise: ex, params: p, metrics: m, quality: q, reps, calibration, pain } = input;
  const out: MovementObservation[] = [];
  const conf = Math.round(q.meanConfidence * q.coverage * 100) / 100;
  const u = ex.primary ? unitLabel(ex.primary.unit, 'es') : '';
  const ue = ex.primary ? unitLabel(ex.primary.unit, 'en') : '';
  const add = (o: Omit<MovementObservation, 'confidence'> & { confidence?: number }) => out.push({ confidence: conf, ...o });

  // Safety first (self-reported; independent from the camera).
  if ((pain.during ?? 0) >= FEEDBACK_RULES.painStop || (pain.after ?? 0) >= FEEDBACK_RULES.painStop) {
    add({ id: 'pain_high', kind: 'safety', metric: 'pain_nrs', rule: `pain ≥ ${FEEDBACK_RULES.painStop}`, threshold: FEEDBACK_RULES.painStop, value: Math.max(pain.during ?? 0, pain.after ?? 0), evidence: {}, confidence: 1,
      text: { es: 'Reportaste dolor alto. Detén el ejercicio y consulta a tu fisioterapeuta o médico antes de continuar.', en: 'You reported high pain. Stop the exercise and consult your physiotherapist or physician before continuing.' } });
  } else if (pain.before !== null && pain.after !== null && pain.after - pain.before >= FEEDBACK_RULES.painIncrease) {
    add({ id: 'pain_up', kind: 'safety', metric: 'pain_nrs', rule: `after − before ≥ ${FEEDBACK_RULES.painIncrease}`, threshold: FEEDBACK_RULES.painIncrease, value: pain.after - pain.before, evidence: {}, confidence: 1,
      text: { es: 'El dolor reportado aumentó tras el ejercicio. Coméntalo con tu profesional de salud; si empeora, detén la práctica.', en: 'Reported pain increased after the exercise. Tell your health professional; if it worsens, stop practising.' } });
  }

  if (!calibration) {
    add({ id: 'no_calibration', kind: 'unavailable', metric: 'calibration', rule: 'stable reference posture not found', threshold: null, value: null, evidence: {},
      text: { es: 'No se pudo calibrar una posición de referencia estable, por lo que no hay mediciones.', en: 'A stable reference posture could not be calibrated, so no measurements are available.' } });
    return out;
  }
  if (q.grade === 'poor') {
    add({ id: 'capture_poor', kind: 'unavailable', metric: 'coverage', rule: 'coverage < 70% or confidence < 0.5', threshold: 0.7, value: q.coverage, evidence: {},
      text: { es: `La cámara no permitió evaluar correctamente el movimiento (cobertura ${Math.round(q.coverage * 100)}%). Las métricas son poco fiables.`, en: `The camera did not allow the movement to be evaluated properly (coverage ${Math.round(q.coverage * 100)}%). Metrics are unreliable.` } });
  } else if (q.lowConfidenceEvents > 0) {
    add({ id: 'landmarks_lost', kind: 'unavailable', metric: 'low_confidence_events', rule: 'no measurable frame > 1.5 s', threshold: 1.5, value: q.lowConfidenceEvents, evidence: {},
      text: { es: `Los puntos anatómicos dejaron de ser visibles ${q.lowConfidenceEvents} vez/veces durante la captura.`, en: `Anatomical landmarks stopped being visible ${q.lowConfidenceEvents} time(s) during capture.` } });
  }
  const discarded = reps.filter((r) => r.discarded);
  if (discarded.length) add({ id: 'reps_discarded', kind: 'unavailable', metric: 'reps_discarded', rule: 'tracking gap > 0.5 s inside a repetition', threshold: 0.5, value: discarded.length, evidence: { reps: discarded.map((r) => r.index) },
    text: { es: `${discarded.length} repetición(es) no se evaluaron por pérdida de seguimiento.`, en: `${discarded.length} repetition(s) were not evaluated due to tracking loss.` } });

  if (ex.mode === 'hold' && m.hold) {
    const h = m.hold;
    add({ id: 'hold_summary', kind: 'info', metric: 'hold_duration', rule: 'descriptive', threshold: null, value: h.durationMs, evidence: {},
      text: { es: `Posición mantenida ${f1(h.durationMs / 1000)} s; oscilación visible RMS ${f1(h.swayRms)} % de la extremidad.`, en: `Position held ${f1(h.durationMs / 1000)} s; visible sway RMS ${f1(h.swayRms)} % of leg length.` } });
    if (p.targetHoldMs) {
      const met = h.longestStableMs >= p.targetHoldMs;
      add({ id: 'hold_target', kind: met ? 'goal_met' : 'review', metric: 'longest_stable', rule: 'longest stable interval vs configured target', threshold: p.targetHoldMs, value: h.longestStableMs, evidence: {},
        text: met ? { es: 'Se alcanzó el tiempo objetivo configurado.', en: 'The configured target time was reached.' }
          : { es: `El intervalo estable más largo (${f1(h.longestStableMs / 1000)} s) fue menor que el objetivo configurado (${f1(p.targetHoldMs / 1000)} s).`, en: `Longest stable interval (${f1(h.longestStableMs / 1000)} s) was shorter than the configured target (${f1(p.targetHoldMs / 1000)} s).` } });
    }
    if (h.lossEvents.length) add({ id: 'hold_loss', kind: 'review', metric: 'sway', rule: '|sway| > loss threshold', threshold: p.swayLossThreshold, value: h.lossEvents.length, evidence: { window: [h.lossEvents[0].t, h.lossEvents[h.lossEvents.length - 1].t] },
      text: { es: `Se observaron ${h.lossEvents.length} desplazamiento(s) amplio(s) del tronco (posible pérdida de la posición).`, en: `${h.lossEvents.length} large trunk displacement(s) observed (possible loss of position).` } });
    return out;
  }

  if (m.repsTotal === 0) {
    add({ id: 'no_reps', kind: 'info', metric: 'reps', rule: 'amplitude never exceeded start threshold', threshold: p.startThreshold, value: 0, evidence: {},
      text: { es: 'No se registraron repeticiones con los umbrales configurados.', en: 'No repetitions were registered with the configured thresholds.' } });
    return out;
  }
  add({ id: 'summary', kind: 'info', metric: 'reps', rule: 'descriptive', threshold: null, value: m.repsTotal, evidence: {},
    text: { es: `${m.repsTotal} repeticiones registradas (${m.repsComplete} completas)` + (m.romMean !== null ? `; recorrido medio estimado ${f1(m.romMean)}${u}.` : '.'),
      en: `${m.repsTotal} repetitions registered (${m.repsComplete} complete)` + (m.romMean !== null ? `; mean estimated excursion ${f1(m.romMean)}${ue}.` : '.') } });

  const inc = reps.filter((r) => !r.discarded && !r.complete);
  if (inc.length) add({ id: 'incomplete', kind: 'review', metric: 'amplitude', rule: 'amplitude < min amplitude OR no full return', threshold: p.minAmplitude, value: inc.length, evidence: { reps: inc.map((r) => r.index) },
    text: { es: `${inc.length} repetición(es) quedaron incompletas según el umbral mínimo configurado (${f1(p.minAmplitude)}${u}) o sin retorno completo.`, en: `${inc.length} repetition(s) were incomplete per the configured minimum (${f1(p.minAmplitude)}${ue}) or lacked a full return.` } });

  if (p.targetRom && m.amplitudeMean !== null) {
    const met = m.amplitudeMean >= p.targetRom;
    add({ id: 'rom_target', kind: met ? 'goal_met' : 'review', metric: 'amplitude_mean', rule: 'mean amplitude vs configured target', threshold: p.targetRom, value: m.amplitudeMean, evidence: { reps: reps.filter((r) => r.complete && r.amplitude < p.targetRom!).map((r) => r.index) },
      text: met ? { es: `El rango observado (${f1(m.amplitudeMean)}${u}) alcanzó el objetivo configurado (${f1(p.targetRom)}${u}).`, en: `Observed range (${f1(m.amplitudeMean)}${ue}) reached the configured target (${f1(p.targetRom)}${ue}).` }
        : { es: `El rango observado (${f1(m.amplitudeMean)}${u}) fue menor que el objetivo configurado (${f1(p.targetRom)}${u}).`, en: `Observed range (${f1(m.amplitudeMean)}${ue}) was below the configured target (${f1(p.targetRom)}${ue}).` } });
  }
  if (p.targetReps) {
    const met = m.repsComplete >= p.targetReps;
    add({ id: 'reps_target', kind: met ? 'goal_met' : 'info', metric: 'reps_complete', rule: 'complete reps vs configured target', threshold: p.targetReps, value: m.repsComplete, evidence: {},
      text: met ? { es: 'Se completaron las repeticiones configuradas.', en: 'The configured repetitions were completed.' }
        : { es: `Se registraron ${m.repsComplete} de ${p.targetReps} repeticiones configuradas.`, en: `${m.repsComplete} of ${p.targetReps} configured repetitions were registered.` } });
  }
  if (p.targetTempoMs) {
    const fast = reps.filter((r) => r.complete && r.durationMs < FEEDBACK_RULES.tempoFastRatio * p.targetTempoMs!);
    if (fast.length) add({ id: 'tempo_fast', kind: 'review', metric: 'rep_duration', rule: `duration < ${FEEDBACK_RULES.tempoFastRatio} × target tempo`, threshold: p.targetTempoMs, value: fast.length, evidence: { reps: fast.map((r) => r.index) },
      text: { es: `${fast.length} repetición(es) fueron más rápidas que el tempo establecido (${f1(p.targetTempoMs / 1000)} s).`, en: `${fast.length} repetition(s) were faster than the set tempo (${f1(p.targetTempoMs / 1000)} s).` } });
    else add({ id: 'tempo_ok', kind: 'goal_met', metric: 'rep_duration', rule: `duration ≥ ${FEEDBACK_RULES.tempoFastRatio} × target tempo`, threshold: p.targetTempoMs, value: m.tempoMeanMs, evidence: {},
      text: { es: 'El tempo se mantuvo dentro del establecido.', en: 'Tempo stayed within the configured one.' } });
  }
  if (m.romCv !== null && m.romCv > FEEDBACK_RULES.romCvReview) add({ id: 'rom_inconsistent', kind: 'review', metric: 'rom_cv', rule: `CV(rom) > ${FEEDBACK_RULES.romCvReview}`, threshold: FEEDBACK_RULES.romCvReview, value: m.romCv, evidence: {},
    text: { es: `Algunas repeticiones tuvieron un recorrido poco consistente (variabilidad ${Math.round(m.romCv * 100)}%).`, en: `Some repetitions had an inconsistent excursion (variability ${Math.round(m.romCv * 100)}%).` } });
  if (m.tempoCv !== null && m.tempoCv > FEEDBACK_RULES.tempoCvReview) add({ id: 'tempo_inconsistent', kind: 'review', metric: 'tempo_cv', rule: `CV(duration) > ${FEEDBACK_RULES.tempoCvReview}`, threshold: FEEDBACK_RULES.tempoCvReview, value: m.tempoCv, evidence: {},
    text: { es: `El tempo varió entre repeticiones (variabilidad ${Math.round(m.tempoCv * 100)}%).`, en: `Tempo varied between repetitions (variability ${Math.round(m.tempoCv * 100)}%).` } });
  for (const rule of ex.compensations) {
    const hit = reps.filter((r) => r.compensations.some((c) => c.id === rule.id));
    if (hit.length) add({ id: `comp_${rule.id}`, kind: 'review', metric: rule.signal, rule: `|Δ ${rule.signal}| > threshold during repetition`, threshold: rule.threshold, value: Math.max(...hit.flatMap((r) => r.compensations.filter((c) => c.id === rule.id).map((c) => c.value))), evidence: { reps: hit.map((r) => r.index) },
      text: { es: `Posible movimiento compensatorio: ${rule.label.es} (en ${hit.length} repetición/es).`, en: `Possible compensatory movement: ${rule.label.en} (in ${hit.length} repetition/s).` } });
  }
  return out;
}
