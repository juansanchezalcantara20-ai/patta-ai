/**
 * Core data model. Every persisted entity is versioned (schemaVersion / metricsVersion)
 * so sessions computed with incompatible methodologies are never compared.
 * See docs/DATA_DICTIONARY.md for field-level documentation.
 */
export const SCHEMA_VERSION = 1;
/** Bump when any metric definition, filter default or rep rule changes. */
export const METRICS_VERSION = '1.0.0';

export type Lang = 'es' | 'en';
export type L10n = Record<Lang, string>;
export type Side = 'left' | 'right';
export type CameraView = 'sagittal' | 'frontal';
export type SourceKind = 'camera' | 'video' | 'demo' | 'manual';

/** Normalised image landmark (x,y in 0..1 of image width/height). */
export interface PoseLandmark {
  x: number;
  y: number;
  /** Model depth estimate (monocular, NOT a clinical 3D measurement). */
  z: number;
  /** Model-reported visibility 0..1. */
  visibility: number;
}

export interface PoseFrame {
  /** Timestamp in ms from the start of the capture (real media time). */
  t: number;
  landmarks: PoseLandmark[] | null;
  /** Frame size in px, required for aspect-correct geometry. */
  width: number;
  height: number;
}

export type SignalId =
  | 'ankle_angle' | 'knee_flexion' | 'hip_flexion' | 'trunk_lean' | 'shank_incl'
  | 'heel_rise' | 'toe_rise' | 'foot_frontal' | 'sway_x' | 'hip_height' | 'knee_frontal';

export type SignalUnit = 'deg' | 'pct_shank' | 'pct_leg' | 'pct_trunk';

export type TrackingMode = 'reps' | 'hold' | 'manual';
export type ImplStatus = 'engine_tested_synthetic' | 'experimental' | 'manual_only';

export interface CompensationRule {
  id: string;
  signal: SignalId;
  /** Max |change from baseline| tolerated during a rep before flagging. */
  threshold: number;
  label: L10n;
}

export interface ExerciseParams {
  /** Signal amplitude (relative to calibrated baseline) that starts a rep. */
  startThreshold: number;
  /** Amplitude needed for a rep to be recorded as complete. */
  minAmplitude: number;
  /** Hysteresis band used for turn detection. */
  hysteresis: number;
  minRepMs: number;
  /** Optional professional-defined goals. Null = descriptive mode only. */
  targetRom: number | null;
  targetReps: number | null;
  targetSets: number | null;
  targetTempoMs: number | null;
  targetHoldMs: number | null;
  /** hold exercises: sway (pct of leg length) considered a loss of position. */
  swayLossThreshold: number;
}

export interface ExerciseDefinition {
  id: string;
  category: 'mobility' | 'strength' | 'functional' | 'balance';
  name: L10n;
  goal: L10n;
  description: L10n;
  equipment: L10n;
  startPosition: L10n;
  movement: L10n;
  joints: L10n;
  muscles: string[];
  compensationsText: L10n;
  view: CameraView;
  requiredLandmarks: ('shoulder' | 'hip' | 'knee' | 'ankle' | 'heel' | 'toe')[];
  bilateralLandmarks?: boolean;
  mode: TrackingMode;
  primary: { signal: SignalId; direction: 1 | -1; unit: SignalUnit } | null;
  secondary: SignalId[];
  compensations: CompensationRule[];
  limitations: L10n;
  warnings: L10n;
  references: string[];
  status: ImplStatus;
  defaults: ExerciseParams;
  /** Kinematic script used by the synthetic generator (demo + tests). */
  synth: string;
}

export interface Calibration {
  t: number;
  /** Baseline value of every signal at the reference posture. */
  baseline: Partial<Record<SignalId, number>>;
  method: 'auto_static_median';
  windowMs: number;
  frames: number;
}

export interface Repetition {
  index: number;
  startT: number;
  peakT: number;
  endT: number;
  durationMs: number;
  outMs: number;
  returnMs: number;
  holdMs: number;
  /** Peak amplitude in movement direction, relative to baseline. */
  amplitude: number;
  /** Full excursion (max − min) of the primary signal inside the rep. */
  rom: number;
  peakVelocity: number;
  complete: boolean;
  incompleteReason: null | 'low_amplitude' | 'no_full_return';
  discarded: null | 'tracking_lost';
  meanConfidence: number;
  compensations: { id: string; value: number; threshold: number }[];
}

export type ObservationKind = 'info' | 'goal_met' | 'review' | 'unavailable' | 'safety';

export interface MovementObservation {
  id: string;
  kind: ObservationKind;
  metric: string;
  rule: string;
  threshold: number | null;
  value: number | null;
  /** Rep indices or [t0,t1] ms windows supporting the observation. */
  evidence: { reps?: number[]; window?: [number, number] };
  confidence: number;
  text: L10n;
}

export interface QualityAssessment {
  framesTotal: number;
  framesValid: number;
  coverage: number;
  meanConfidence: number;
  minConfidence: number;
  fps: number;
  discardedJumps: number;
  lowConfidenceEvents: number;
  repsEvaluable: number;
  repsDiscarded: number;
  /** Capture quality grade, reported separately from execution quality. */
  grade: 'good' | 'fair' | 'poor';
  reasons: string[];
}

export interface ScoreComponent { id: string; weight: number; value: number | null; detail: string }
export interface QualityScore {
  evaluable: boolean;
  total: number | null;
  components: ScoreComponent[];
  reasonNotEvaluable?: string;
  experimental: true;
}

export interface PainLog {
  before: number | null;
  during: number | null;
  after: number | null;
  stability: number | null;
  fatigue: number | null;
  notes: string;
}

export interface ModelVersion { provider: string; model: string; runtime: string; delegate: string }

export interface HoldSummary {
  durationMs: number;
  swayRms: number;
  swayRange: number;
  swayPath: number;
  lossEvents: { t: number; value: number }[];
  longestStableMs: number;
}

export interface SessionSeries {
  t: number[];
  raw: (number | null)[];
  filtered: (number | null)[];
  confidence: number[];
  secondary: Partial<Record<SignalId, (number | null)[]>>;
}

/** Compact pose track for replay: per frame 33 × (x,y,visibility) or null. */
export interface PoseTrack { t: number[]; frames: (number[] | null)[]; width: number; height: number }

export interface SessionMetrics {
  repsTotal: number;
  repsComplete: number;
  repsIncomplete: number;
  durationMs: number;
  timeUnderMovementMs: number;
  tempoMeanMs: number | null;
  tempoCv: number | null;
  romMean: number | null;
  romMax: number | null;
  romMin: number | null;
  romCv: number | null;
  amplitudeMean: number | null;
  compensationRate: number | null;
  hold: HoldSummary | null;
}

export interface Session {
  id: string;
  schemaVersion: number;
  metricsVersion: string;
  createdAt: string;
  exerciseId: string;
  side: Side;
  view: CameraView;
  source: SourceKind;
  /** True when landmarks came from the synthetic generator (demo). */
  synthetic: boolean;
  setNumber: number;
  params: ExerciseParams;
  model: ModelVersion | null;
  filter: { type: 'one_euro' | 'ema' | 'none'; minCutoff: number; beta: number };
  calibration: Calibration | null;
  reps: Repetition[];
  metrics: SessionMetrics;
  quality: QualityAssessment | null;
  observations: MovementObservation[];
  score: QualityScore | null;
  pain: PainLog;
  series: SessionSeries | null;
  poseTrack: PoseTrack | null;
  hasVideo: boolean;
  therapistNote: string;
  /** Manual logs (exercises without a reliable measurement engine). */
  manual: { reps: number; sets: number } | null;
}

export interface PlanItem {
  exerciseId: string;
  side: Side | 'both';
  params: Partial<ExerciseParams>;
  weeklyFrequency: number | null;
  note: string;
}
export interface ExercisePlan {
  schemaVersion: number;
  /** User attests the plan was indicated by a health professional. */
  professionalConfirmed: boolean;
  professionalName: string;
  updatedAt: string;
  items: PlanItem[];
}

export interface UserPreferences {
  lang: Lang;
  theme: 'light' | 'dark' | 'system';
  onboarded: boolean;
  consentAt: string | null;
  sound: boolean;
  model: 'lite' | 'full';
  filter: Session['filter'];
  keepVideos: boolean;
  defaultSide: Side;
  scoreWeights: Record<string, number>;
  minVisibility: number;
  /** Seconds of countdown before a live camera capture starts measuring. */
  countdownS: number;
}

/** Self-reported context of the injury. Sensitive health data: stored only on the device. */
export type RedFlag = 'cannot_bear_weight' | 'deformity' | 'numb_cold' | 'worsening' | 'calf';
export interface IntakeProfile {
  schemaVersion: number;
  updatedAt: string;
  injuryDate: string | null;
  side: Side;
  evaluatedByProfessional: boolean;
  inTherapy: boolean;
  therapySessions: number | null;
  weightBearing: 'none' | 'partial' | 'full';
  painNow: number | null;
  redFlags: RedFlag[];
}
