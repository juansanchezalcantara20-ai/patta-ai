import type { PoseLandmark, Side } from '@/types';

/** BlazePose / MediaPipe Pose Landmarker 33-keypoint topology. */
export const LM = {
  nose: 0, leftEye: 2, rightEye: 5, leftEar: 7, rightEar: 8,
  leftShoulder: 11, rightShoulder: 12, leftElbow: 13, rightElbow: 14,
  leftWrist: 15, rightWrist: 16, leftHip: 23, rightHip: 24,
  leftKnee: 25, rightKnee: 26, leftAnkle: 27, rightAnkle: 28,
  leftHeel: 29, rightHeel: 30, leftToe: 31, rightToe: 32,
} as const;

export const POSE_CONNECTIONS: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [29, 31], [27, 31],
  [24, 26], [26, 28], [28, 30], [30, 32], [28, 32],
];

export type JointName = 'shoulder' | 'hip' | 'knee' | 'ankle' | 'heel' | 'toe';

const SIDE_INDEX: Record<Side, Record<JointName, number>> = {
  left: { shoulder: 11, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 },
  right: { shoulder: 12, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 },
};

export const idx = (side: Side, joint: JointName): number => SIDE_INDEX[side][joint];
export const other = (side: Side): Side => (side === 'left' ? 'right' : 'left');

export interface Pt { x: number; y: number }

/**
 * Converts a normalised landmark to pixel space. Angles MUST be computed in
 * pixel space: normalised coordinates are anisotropic whenever width ≠ height,
 * which would distort every angle (up to tens of degrees on 9:16 video).
 */
export const toPx = (l: PoseLandmark, width: number, height: number): Pt => ({ x: l.x * width, y: l.y * height });

/**
 * Picks the body side better seen by the camera (mean visibility of the leg
 * chain). Used only as a suggestion; the user's explicit choice always wins.
 */
export function suggestSide(landmarks: PoseLandmark[]): { side: Side; margin: number } {
  const score = (s: Side) =>
    (['hip', 'knee', 'ankle', 'heel', 'toe'] as JointName[]).reduce((a, j) => a + (landmarks[idx(s, j)]?.visibility ?? 0), 0) / 5;
  const l = score('left');
  const r = score('right');
  return { side: l >= r ? 'left' : 'right', margin: Math.abs(l - r) };
}
