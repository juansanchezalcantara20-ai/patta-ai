import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { ModelVersion, PoseLandmark } from '@/types';
import { selectSubject, type PoseProvider } from './provider';

const base = () => new URL('.', document.baseURI).href;

/**
 * MediaPipe Pose Landmarker (BlazePose GHUM, 33 keypoints incl. heel and foot
 * index). Model and WASM runtime are self-hosted: no frame, landmark or request
 * ever leaves the device.
 */
export class MediaPipePoseProvider implements PoseProvider {
  lastPersonCount = 0;
  private prev: { x: number; y: number } | null = null;
  private lastTs = -1;
  private constructor(private lm: PoseLandmarker, readonly info: ModelVersion) {}

  static async create(model: 'lite' | 'full' = 'full'): Promise<MediaPipePoseProvider> {
    const fileset = await FilesetResolver.forVisionTasks(`${base()}wasm`);
    const make = (delegate: 'GPU' | 'CPU') =>
      PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${base()}models/pose_landmarker_${model}.task`, delegate },
        runningMode: 'VIDEO', numPoses: 2,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      });
    let delegate: 'GPU' | 'CPU' = 'GPU';
    let lm: PoseLandmarker;
    try { lm = await make('GPU'); } catch { delegate = 'CPU'; lm = await make('CPU'); }
    return new MediaPipePoseProvider(lm, { provider: 'mediapipe-tasks-vision', model: `pose_landmarker_${model} (float16)`, runtime: 'wasm', delegate });
  }

  detect(source: TexImageSource, timestampMs: number): PoseLandmark[] | null {
    // VIDEO mode requires strictly increasing timestamps.
    const ts = Math.max(Math.round(timestampMs), this.lastTs + 1);
    this.lastTs = ts;
    const res = this.lm.detectForVideo(source as HTMLVideoElement, ts);
    const poses = (res.landmarks ?? []).map((p) => p.map((l) => ({ x: l.x, y: l.y, z: l.z, visibility: l.visibility ?? 0 })));
    this.lastPersonCount = poses.length;
    const sel = selectSubject(poses, this.prev);
    if (!sel) return null;
    this.prev = sel.centre;
    return sel.pose;
  }

  close(): void { this.lm.close(); }
}
