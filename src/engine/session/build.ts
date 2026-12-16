import { SCHEMA_VERSION, type ExerciseDefinition, type ExerciseParams, type ModelVersion, type PainLog, type PoseFrame, type Session, type Side, type SourceKind } from '@/types';
import { SessionAnalyzer, type AnalysisResult } from './analyzer';
import { generateObservations } from '@/engine/feedback/rules';
import { computeScore, DEFAULT_WEIGHTS } from '@/engine/scoring/mqs';
import { DEFAULT_FILTER, type FilterConfig } from '@/engine/pose/filters';

export const EMPTY_PAIN: PainLog = { before: null, during: null, after: null, stability: null, fatigue: null, notes: '' };

export const newId = (): string =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

export interface ComposeInput {
  exercise: ExerciseDefinition; side: Side; source: SourceKind; params: ExerciseParams; result: AnalysisResult;
  pain?: PainLog; model?: ModelVersion | null; filter?: FilterConfig; weights?: Record<string, number>;
  setNumber?: number; hasVideo?: boolean; synthetic?: boolean;
}

/** Assembles the persisted Session entity from an analysis result. */
export function composeSession(i: ComposeInput): Session {
  const pain = i.pain ?? EMPTY_PAIN;
  const base = { exercise: i.exercise, params: i.params, metrics: i.result.metrics, quality: i.result.quality, reps: i.result.reps, calibration: i.result.calibration, pain };
  return {
    id: newId(), schemaVersion: SCHEMA_VERSION, metricsVersion: i.result.metricsVersion, createdAt: new Date().toISOString(),
    exerciseId: i.exercise.id, side: i.side, view: i.exercise.view, source: i.source, synthetic: i.synthetic ?? i.source === 'demo',
    setNumber: i.setNumber ?? 1, params: i.params, model: i.model ?? null, filter: i.filter ?? DEFAULT_FILTER,
    calibration: i.result.calibration, reps: i.result.reps, metrics: i.result.metrics, quality: i.result.quality,
    observations: generateObservations(base),
    score: computeScore(i.exercise, i.params, i.result.metrics, i.result.quality, i.weights ?? DEFAULT_WEIGHTS),
    pain, series: i.result.series, poseTrack: i.result.poseTrack, hasVideo: i.hasVideo ?? false, therapistNote: '', manual: null,
  };
}

/** Re-derives observations and score (e.g. after the pain log is completed). */
export function refreshDerived(s: Session, exercise: ExerciseDefinition, weights?: Record<string, number>): Session {
  if (!s.quality) return s;
  return {
    ...s,
    observations: generateObservations({ exercise, params: s.params, metrics: s.metrics, quality: s.quality, reps: s.reps, calibration: s.calibration, pain: s.pain }),
    score: computeScore(exercise, s.params, s.metrics, s.quality, weights ?? DEFAULT_WEIGHTS),
  };
}

export function analyzeFrames(frames: PoseFrame[], exercise: ExerciseDefinition, side: Side, params: ExerciseParams, filter?: FilterConfig): AnalysisResult {
  const an = new SessionAnalyzer({ exercise, side, params, filter });
  for (const f of frames) an.push(f);
  return an.finalize();
}
