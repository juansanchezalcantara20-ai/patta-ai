import type { PoseFrame, QualityAssessment, Side } from '@/types';
import { idx, type JointName } from '@/engine/pose/landmarks';

export type FrameIssue = 'no_person' | 'low_visibility' | 'out_of_frame' | 'too_small';
export interface FrameQuality { valid: boolean; confidence: number; issues: FrameIssue[] }

/**
 * Engineering defaults (not clinically derived): a frame is measurable only if
 * every landmark required by the exercise is visible, inside the image and the
 * limb is large enough for sub-degree pixel quantisation not to dominate.
 */
export const QUALITY_DEFAULTS = { minVisibility: 0.5, margin: 0.01, minLegFraction: 0.15 };

export function requiredIndices(side: Side, joints: JointName[], bilateral = false): number[] {
  const out = joints.map((j) => idx(side, j));
  if (bilateral) out.push(...joints.map((j) => idx(side === 'left' ? 'right' : 'left', j)));
  return out;
}

export function assessFrame(frame: PoseFrame, required: number[], minVisibility = QUALITY_DEFAULTS.minVisibility): FrameQuality {
  const lms = frame.landmarks;
  if (!lms || lms.length < 33) return { valid: false, confidence: 0, issues: ['no_person'] };
  const issues: FrameIssue[] = [];
  let sum = 0;
  let minV = 1;
  let minY = 1, maxY = 0, minX = 1, maxX = 0;
  for (const i of required) {
    const l = lms[i];
    sum += l.visibility;
    minV = Math.min(minV, l.visibility);
    minY = Math.min(minY, l.y); maxY = Math.max(maxY, l.y);
    minX = Math.min(minX, l.x); maxX = Math.max(maxX, l.x);
    const m = QUALITY_DEFAULTS.margin;
    if (l.x < m || l.x > 1 - m || l.y < m || l.y > 1 - m) { if (!issues.includes('out_of_frame')) issues.push('out_of_frame'); }
  }
  if (minV < minVisibility) issues.push('low_visibility');
  // Limb extent (either axis, px) relative to the shorter image side.
  const extent = Math.max((maxX - minX) * frame.width, (maxY - minY) * frame.height) / Math.min(frame.width, frame.height);
  if (required.length >= 3 && extent < QUALITY_DEFAULTS.minLegFraction) issues.push('too_small');
  return { valid: issues.length === 0, confidence: sum / required.length, issues };
}

export function gradeCapture(q: Omit<QualityAssessment, 'grade' | 'reasons'>): Pick<QualityAssessment, 'grade' | 'reasons'> {
  const reasons: string[] = [];
  if (q.coverage < 0.9) reasons.push('coverage');
  if (q.meanConfidence < 0.7) reasons.push('confidence');
  if (q.fps < 15) reasons.push('fps');
  if (q.repsDiscarded > 0) reasons.push('discarded_reps');
  let grade: QualityAssessment['grade'] = 'good';
  if (q.coverage < 0.9 || q.meanConfidence < 0.7 || q.fps < 15) grade = 'fair';
  if (q.coverage < 0.7 || q.meanConfidence < 0.5 || q.fps < 8) grade = 'poor';
  return { grade, reasons };
}
