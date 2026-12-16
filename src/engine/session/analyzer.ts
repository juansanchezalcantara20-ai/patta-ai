import {
  METRICS_VERSION, type Calibration, type CameraView, type ExerciseDefinition, type ExerciseParams, type HoldSummary,
  type PoseFrame, type PoseLandmark, type PoseTrack, type QualityAssessment, type Repetition, type SessionMetrics,
  type SessionSeries, type Side, type SignalId,
} from '@/types';
import { computeSignals, type SignalValues } from '@/engine/biomechanics/signals';
import { cv, makeFilter, mean, median, type FilterConfig, type ScalarFilter, DEFAULT_FILTER } from '@/engine/pose/filters';
import { assessFrame, gradeCapture, requiredIndices, type FrameIssue, QUALITY_DEFAULTS } from '@/engine/quality/quality';
import { RepCounter, type RepPhase } from '@/engine/repetitions/repCounter';

export type AnalyzerStatus = 'waiting' | 'calibrating' | 'tracking' | 'low_confidence';

export interface AnalyzerOptions {
  exercise: ExerciseDefinition;
  side: Side;
  view?: CameraView;
  params: ExerciseParams;
  filter?: FilterConfig;
  minVisibility?: number;
  calibrationMs?: number;
  /** Continuous time without a measurable frame before the evaluation halts. */
  haltMs?: number;
  keepPoseTrack?: boolean;
}

export interface LiveSnapshot {
  status: AnalyzerStatus;
  issues: FrameIssue[];
  calibrationProgress: number;
  value: number | null;
  phase: RepPhase;
  repsTotal: number;
  repsComplete: number;
  confidence: number;
  holdMs: number;
  lastRep: Repetition | null;
  newRep: boolean;
}

export interface AnalysisResult {
  metricsVersion: string;
  calibration: Calibration | null;
  reps: Repetition[];
  metrics: SessionMetrics;
  quality: QualityAssessment;
  series: SessionSeries;
  poseTrack: PoseTrack | null;
}

const JUMP_FRACTION = 0.35; // of leg length between consecutive frames (<120 ms apart)

/**
 * Streaming session analyzer, independent of any UI and of the pose provider.
 * The same instance logic serves live camera, recorded video and synthetic demo.
 */
export class SessionAnalyzer {
  private ex: ExerciseDefinition;
  private side: Side;
  private view: CameraView;
  private params: ExerciseParams;
  private required: number[];
  private wanted: SignalId[];
  private filters: ScalarFilter[] = [];
  private filterCfg: FilterConfig;
  private minVis: number;
  private calibMs: number;
  private haltMs: number;
  private counter: RepCounter;
  private calibration: Calibration | null = null;
  private calibBuf: { t: number; s: SignalValues }[] = [];
  private status: AnalyzerStatus = 'waiting';
  private lastValidT: number | null = null;
  private prevLm: { t: number; lms: PoseLandmark[] } | null = null;
  private jumpStreak = 0;
  private reps: Repetition[] = [];
  private series: SessionSeries = { t: [], raw: [], filtered: [], confidence: [], secondary: {} };
  private track: PoseTrack | null;
  private framesValid = 0;
  private confSum = 0;
  private confMin = 1;
  private jumps = 0;
  private lowConfEvents = 0;
  private lastIssues: FrameIssue[] = [];
  private lastRep: Repetition | null = null;
  // hold mode
  private holdStartT: number | null = null;
  private holdSamples: { t: number; v: number }[] = [];
  private lossEvents: { t: number; value: number }[] = [];

  constructor(opts: AnalyzerOptions) {
    this.ex = opts.exercise;
    this.side = opts.side;
    this.view = opts.view ?? opts.exercise.view;
    this.params = opts.params;
    this.filterCfg = opts.filter ?? DEFAULT_FILTER;
    this.minVis = opts.minVisibility ?? QUALITY_DEFAULTS.minVisibility;
    this.calibMs = opts.calibrationMs ?? 1500;
    this.haltMs = opts.haltMs ?? 1500;
    this.required = requiredIndices(this.side, this.ex.requiredLandmarks, this.ex.bilateralLandmarks);
    this.wanted = [...new Set([...(this.ex.primary ? [this.ex.primary.signal] : []), ...this.ex.secondary])];
    for (const s of this.ex.secondary) this.series.secondary[s] = [];
    this.track = opts.keepPoseTrack === false ? null : { t: [], frames: [], width: 0, height: 0 };
    this.counter = new RepCounter({
      startThreshold: this.params.startThreshold, minAmplitude: this.params.minAmplitude,
      hysteresis: this.params.hysteresis, minRepMs: this.params.minRepMs, maxGapMs: 500,
    });
  }

  get filterConfig(): FilterConfig { return this.filterCfg; }

  /** Discards the reference posture; the next stable window becomes the new one. */
  recalibrate(): void { this.calibration = null; this.calibBuf = []; this.status = 'waiting'; }

  private smooth(lms: PoseLandmark[], t: number): PoseLandmark[] {
    if (!this.filters.length) for (let i = 0; i < 66; i++) this.filters.push(makeFilter(this.filterCfg));
    return lms.map((l, i) => ({ ...l, x: this.filters[2 * i].filter(l.x, t), y: this.filters[2 * i + 1].filter(l.y, t) }));
  }

  private isJump(frame: PoseFrame): boolean {
    const prev = this.prevLm;
    const lms = frame.landmarks!;
    if (!prev || frame.t - prev.t > 120) return false;
    const h = this.required;
    let minY = 1, maxY = 0, minX = 1, maxX = 0;
    for (const i of h) { minY = Math.min(minY, lms[i].y); maxY = Math.max(maxY, lms[i].y); minX = Math.min(minX, lms[i].x); maxX = Math.max(maxX, lms[i].x); }
    const scale = Math.max(0.05 * frame.height, (maxY - minY) * frame.height, (maxX - minX) * frame.width);
    for (const i of h) {
      const d = Math.hypot((lms[i].x - prev.lms[i].x) * frame.width, (lms[i].y - prev.lms[i].y) * frame.height);
      if (d > JUMP_FRACTION * scale) return true;
    }
    return false;
  }

  push(frame: PoseFrame): LiveSnapshot {
    const q = assessFrame(frame, this.required, this.minVis);
    let valid = q.valid;
    this.lastIssues = q.issues;
    if (this.track) {
      this.track.width = frame.width; this.track.height = frame.height;
      this.track.t.push(Math.round(frame.t));
      this.track.frames.push(frame.landmarks ? frame.landmarks.flatMap((l) => [Math.round(l.x * 1e4) / 1e4, Math.round(l.y * 1e4) / 1e4, Math.round(l.visibility * 100) / 100]) : null);
    }
    if (valid && this.isJump(frame)) {
      this.jumpStreak++;
      if (this.jumpStreak < 3) { valid = false; this.jumps++; }
      else { this.filters.forEach((f) => f.reset()); this.jumpStreak = 0; } // persistent → accept new position
    } else this.jumpStreak = 0;
    if (frame.landmarks && q.valid) this.prevLm = { t: frame.t, lms: frame.landmarks };

    let rawPrimary: number | null = null;
    let filtPrimary: number | null = null;
    let rel: number | null = null;
    let filtSignals: SignalValues = {};
    let newRep = false;
    if (valid && frame.landmarks) {
      const raw = computeSignals(frame.landmarks, frame.width, frame.height, this.side, this.view, this.wanted);
      filtSignals = computeSignals(this.smooth(frame.landmarks, frame.t), frame.width, frame.height, this.side, this.view, this.wanted);
      const p = this.ex.primary;
      if (p) { rawPrimary = raw[p.signal] ?? null; filtPrimary = filtSignals[p.signal] ?? null; }
      if (p && filtPrimary === null) valid = false;
    }
    if (valid) {
      this.framesValid++; this.confSum += q.confidence; this.confMin = Math.min(this.confMin, q.confidence);
      if (this.status === 'low_confidence') this.status = this.calibration ? 'tracking' : 'calibrating';
      this.lastValidT = frame.t;
      if (!this.calibration) this.calibrate(frame.t, filtSignals);
    } else if (this.lastValidT !== null && frame.t - this.lastValidT > this.haltMs && this.status !== 'low_confidence') {
      this.status = 'low_confidence'; this.lowConfEvents++;
      if (!this.calibration) this.calibBuf = [];
    } else if (this.lastValidT === null && frame.t > this.haltMs) this.status = this.status === 'waiting' ? 'waiting' : this.status;

    const base = this.calibration?.baseline;
    const p = this.ex.primary;
    if (p && base && valid && filtPrimary !== null) rel = p.direction * (filtPrimary - (base[p.signal] ?? 0));
    const rawRel = p && base && rawPrimary !== null ? p.direction * (rawPrimary - (base[p.signal] ?? 0)) : null;

    this.series.t.push(Math.round(frame.t));
    this.series.raw.push(rawRel === null ? null : round2(rawRel));
    this.series.filtered.push(rel === null ? null : round2(rel));
    this.series.confidence.push(Math.round(q.confidence * 100) / 100);
    for (const s of this.ex.secondary) {
      const v = valid && base ? filtSignals[s] : null;
      this.series.secondary[s]!.push(v === null || v === undefined ? null : round2(v - (base?.[s] ?? 0)));
    }

    if (this.calibration && this.ex.mode === 'reps') {
      const done = this.counter.push(frame.t, rel, q.confidence);
      if (done) { this.lastRep = this.attachCompensations(done); this.reps.push(this.lastRep); newRep = true; }
    }
    if (this.calibration && this.ex.mode === 'hold' && rel !== null) {
      if (this.holdStartT === null) this.holdStartT = frame.t;
      this.holdSamples.push({ t: frame.t, v: rel });
      const last = this.lossEvents[this.lossEvents.length - 1];
      if (Math.abs(rel) > this.params.swayLossThreshold && (!last || frame.t - last.t > 1000)) this.lossEvents.push({ t: frame.t, value: round2(rel) });
    }
    return {
      status: this.status, issues: valid ? [] : this.lastIssues,
      calibrationProgress: this.calibration ? 1 : this.calibBuf.length ? Math.min(1, (frame.t - this.calibBuf[0].t) / this.calibMs) : 0,
      value: rel, phase: this.counter.phase,
      repsTotal: this.reps.filter((r) => !r.discarded).length,
      repsComplete: this.reps.filter((r) => r.complete).length,
      confidence: q.confidence,
      holdMs: this.holdStartT !== null && this.lastValidT !== null ? this.lastValidT - this.holdStartT : 0,
      lastRep: this.lastRep, newRep,
    };
  }

  /** Auto calibration: median of every signal over a stable window of valid frames. */
  private calibrate(t: number, s: SignalValues): void {
    this.status = 'calibrating';
    const p = this.ex.primary?.signal;
    this.calibBuf.push({ t, s });
    if (p) {
      const vals = this.calibBuf.map((b) => b.s[p] as number).sort((a, b) => a - b);
      // Robust spread (10th–90th percentile) so isolated noisy frames do not block calibration.
      const range = vals[Math.floor((vals.length - 1) * 0.9)] - vals[Math.ceil((vals.length - 1) * 0.1)];
      // The posture must be still: restart the window if the primary signal moves.
      if (range > Math.max(this.params.startThreshold, 1e-6)) { this.calibBuf = [{ t, s }]; return; }
    }
    if (t - this.calibBuf[0].t < this.calibMs || this.calibBuf.length < 5) return;
    const baseline: Calibration['baseline'] = {};
    for (const id of this.wanted) {
      const vals = this.calibBuf.map((b) => b.s[id]).filter((v): v is number => typeof v === 'number');
      if (vals.length) baseline[id] = median(vals);
    }
    this.calibration = { t, baseline, method: 'auto_static_median', windowMs: this.calibMs, frames: this.calibBuf.length };
    this.status = 'tracking';
  }

  private attachCompensations(rep: Omit<Repetition, 'compensations'>): Repetition {
    const comps: Repetition['compensations'] = [];
    const T = this.series.t;
    for (const rule of this.ex.compensations) {
      const arr = this.series.secondary[rule.signal];
      if (!arr) continue;
      let max = 0;
      for (let i = T.length - 1; i >= 0 && T[i] >= rep.startT; i--) {
        if (T[i] <= rep.endT && arr[i] !== null) max = Math.max(max, Math.abs(arr[i] as number));
      }
      if (max > rule.threshold) comps.push({ id: rule.id, value: round2(max), threshold: rule.threshold });
    }
    return { ...rep, compensations: comps };
  }

  finalize(): AnalysisResult {
    this.counter.flush();
    const T = this.series.t;
    const n = T.length;
    const durationMs = n > 1 ? T[n - 1] - T[0] : 0;
    const ok = this.reps.filter((r) => !r.discarded);
    const complete = ok.filter((r) => r.complete);
    const durs = complete.map((r) => r.durationMs);
    const roms = complete.map((r) => r.rom);
    const quality0 = {
      framesTotal: n, framesValid: this.framesValid,
      coverage: n ? this.framesValid / n : 0,
      meanConfidence: this.framesValid ? this.confSum / this.framesValid : 0,
      minConfidence: this.framesValid ? this.confMin : 0,
      fps: durationMs > 0 ? ((n - 1) * 1000) / durationMs : 0,
      discardedJumps: this.jumps, lowConfidenceEvents: this.lowConfEvents,
      repsEvaluable: ok.length, repsDiscarded: this.reps.length - ok.length,
    };
    const metrics: SessionMetrics = {
      repsTotal: ok.length, repsComplete: complete.length, repsIncomplete: ok.length - complete.length,
      durationMs,
      timeUnderMovementMs: ok.reduce((a, r) => a + r.durationMs, 0),
      tempoMeanMs: durs.length ? mean(durs) : null,
      tempoCv: cv(durs),
      romMean: roms.length ? mean(roms) : null,
      romMax: roms.length ? Math.max(...roms) : null,
      romMin: roms.length ? Math.min(...roms) : null,
      romCv: cv(roms),
      amplitudeMean: complete.length ? mean(complete.map((r) => r.amplitude)) : null,
      compensationRate: ok.length && this.ex.compensations.length ? ok.filter((r) => r.compensations.length).length / ok.length : null,
      hold: this.ex.mode === 'hold' ? this.holdSummary() : null,
    };
    return {
      metricsVersion: METRICS_VERSION, calibration: this.calibration, reps: this.reps, metrics,
      quality: { ...quality0, ...gradeCapture(quality0) }, series: this.series, poseTrack: this.track,
    };
  }

  private holdSummary(): HoldSummary {
    const s = this.holdSamples;
    if (s.length < 2) return { durationMs: 0, swayRms: 0, swayRange: 0, swayPath: 0, lossEvents: [], longestStableMs: 0 };
    const vals = s.map((x) => x.v);
    const m = mean(vals);
    let path = 0, longest = 0, stableStart = s[0].t;
    for (let i = 1; i < s.length; i++) {
      path += Math.abs(s[i].v - s[i - 1].v);
      if (Math.abs(s[i].v) > this.params.swayLossThreshold || s[i].t - s[i - 1].t > 500) stableStart = s[i].t;
      longest = Math.max(longest, s[i].t - stableStart);
    }
    return {
      durationMs: s[s.length - 1].t - s[0].t,
      swayRms: round2(Math.sqrt(mean(vals.map((v) => (v - m) ** 2)))),
      swayRange: round2(Math.max(...vals) - Math.min(...vals)),
      swayPath: round2(path), lossEvents: this.lossEvents, longestStableMs: longest,
    };
  }
}

const round2 = (v: number) => Math.round(v * 100) / 100;
