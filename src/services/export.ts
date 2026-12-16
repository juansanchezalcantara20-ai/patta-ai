import type { Session } from '@/types';
import { exerciseById } from '@/data/exercises';

export function download(filename: string, data: string | Blob, mime = 'text/plain') {
  const blob = typeof data === 'string' ? new Blob([data], { type: `${mime};charset=utf-8` }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (rows: unknown[][]) => rows.map((r) => r.map(esc).join(',')).join('\n') + '\n';

/** One row per repetition, with full provenance columns for traceability. */
export function repsCsv(sessions: Session[]): string {
  const head = ['session_id', 'created_at', 'exercise_id', 'side', 'source', 'synthetic', 'metrics_version', 'model', 'unit', 'rep', 'start_ms', 'peak_ms', 'end_ms', 'duration_ms', 'out_ms', 'return_ms', 'hold_ms', 'amplitude', 'rom', 'peak_velocity_per_s', 'complete', 'incomplete_reason', 'discarded', 'mean_confidence', 'compensations'];
  const rows: unknown[][] = [head];
  for (const s of sessions) {
    const unit = exerciseById(s.exerciseId)?.primary?.unit ?? '';
    for (const r of s.reps) rows.push([s.id, s.createdAt, s.exerciseId, s.side, s.source, s.synthetic, s.metricsVersion, s.model?.model ?? '', unit, r.index, Math.round(r.startT), Math.round(r.peakT), Math.round(r.endT), Math.round(r.durationMs), Math.round(r.outMs), Math.round(r.returnMs), Math.round(r.holdMs), r.amplitude.toFixed(2), r.rom.toFixed(2), r.peakVelocity.toFixed(1), r.complete, r.incompleteReason ?? '', r.discarded ?? '', r.meanConfidence.toFixed(2), r.compensations.map((c) => c.id).join('|')]);
  }
  return toCsv(rows);
}

/** One row per session: the historical summary. */
export function sessionsCsv(sessions: Session[]): string {
  const head = ['session_id', 'created_at', 'exercise_id', 'side', 'source', 'synthetic', 'metrics_version', 'set', 'reps_total', 'reps_complete', 'reps_incomplete', 'duration_ms', 'tempo_mean_ms', 'tempo_cv', 'rom_mean', 'rom_max', 'rom_min', 'rom_cv', 'amplitude_mean', 'compensation_rate', 'hold_ms', 'sway_rms', 'score', 'capture_grade', 'coverage', 'mean_confidence', 'fps', 'pain_before', 'pain_during', 'pain_after', 'stability', 'fatigue'];
  const rows: unknown[][] = [head];
  const n = (v: number | null | undefined, d = 2) => (v === null || v === undefined ? '' : v.toFixed(d));
  for (const s of sessions) {
    const m = s.metrics, q = s.quality;
    rows.push([s.id, s.createdAt, s.exerciseId, s.side, s.source, s.synthetic, s.metricsVersion, s.setNumber, s.manual?.reps ?? m.repsTotal, m.repsComplete, m.repsIncomplete, Math.round(m.durationMs), n(m.tempoMeanMs, 0), n(m.tempoCv, 3), n(m.romMean), n(m.romMax), n(m.romMin), n(m.romCv, 3), n(m.amplitudeMean), n(m.compensationRate, 3), n(m.hold?.durationMs, 0), n(m.hold?.swayRms), s.score?.evaluable ? s.score.total : '', q?.grade ?? '', n(q?.coverage, 3), n(q?.meanConfidence, 3), n(q?.fps, 1), s.pain.before ?? '', s.pain.during ?? '', s.pain.after ?? '', s.pain.stability ?? '', s.pain.fatigue ?? '']);
  }
  return toCsv(rows);
}

export interface JsonExportOptions { includeSeries: boolean; includePose: boolean; removePersonal: boolean }

/** Structured JSON. `removePersonal` strips free-text notes and pose tracks. */
export function sessionsJson(sessions: Session[], o: JsonExportOptions): string {
  const out = sessions.map((s) => ({
    ...s,
    series: o.includeSeries ? s.series : null,
    poseTrack: o.includePose && !o.removePersonal ? s.poseTrack : null,
    therapistNote: o.removePersonal ? '' : s.therapistNote,
    pain: o.removePersonal ? { ...s.pain, notes: '' } : s.pain,
    hasVideo: false,
  }));
  return JSON.stringify({ app: 'ReMotion AI', exportVersion: 1, exportedAt: new Date().toISOString(), disclaimer: 'Experimental movement-tracking data. Not a medical device; not a diagnosis.', sessions: out }, null, 2);
}
