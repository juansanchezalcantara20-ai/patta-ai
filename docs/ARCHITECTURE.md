# Architecture

ReMotion AI is a static React + TypeScript + Vite single-page app. Pose estimation, biomechanics, feedback and storage all run in the browser; there is no backend.

> Experimental software. Not a medical device and not clinically evaluated. Automated tests use synthetic sequences and verify the software only.

## 1. Layers

| Layer | Location | Depends on | Role |
|---|---|---|---|
| UI pages | `src/pages`, `src/components`, `src/i18n` | features, engine types, services | Routing, forms, charts, bilingual text (ES/EN), preferences |
| Capture features | `src/features/capture` | engine, pose provider | Feed frames into the analyzer from camera, video file or synthetic demo; draw the overlay and HUD |
| Engine | `src/engine` | `src/types` only | Pure TypeScript: quality gating, filtering, signals, calibration, repetition FSM, hold metrics, feedback rules, score, analytics. No React, no DOM (except the MediaPipe provider) |
| Services | `src/services` | types, `idb` | IndexedDB persistence, CSV/JSON export and import, annotated-video export |
| Static data | `src/data` | types | Exercise catalogue, references, evidence matrix, anatomy text |

The engine is UI-independent: the same `SessionAnalyzer` instance logic serves live camera, recorded video, the demo and the unit tests.

## 2. Pipeline

```mermaid
flowchart TD
  CAM[Camera frame<br/>requestAnimationFrame] --> PP
  VID[Video file<br/>seek to media time, 30 Hz] --> PP
  PP[PoseProvider.detect<br/>MediaPipe Pose Landmarker<br/>33 landmarks, subject selection] --> PF[PoseFrame t, landmarks, width, height]
  SYN[Synthetic generator<br/>demo and tests] --> PF
  PF --> Q[Frame quality<br/>visibility, framing, size]
  Q --> J[Jump gate<br/>discard implausible displacement]
  J --> F[Landmark filter<br/>One Euro / EMA / none]
  J --> RAWS[Signals from raw landmarks]
  F --> S[Signals from filtered landmarks<br/>pixel space, atan2]
  S --> C[Calibration<br/>median of a still window]
  C --> REL[Change from baseline x direction]
  RAWS --> SER
  REL --> FSM[Repetition FSM<br/>reps mode]
  REL --> HOLD[Hold metrics<br/>hold mode]
  REL --> SER[SessionSeries raw + filtered]
  FSM --> COMP[Compensation checks<br/>secondary signals per rep]
  COMP --> M[SessionMetrics + QualityAssessment]
  HOLD --> M
  M --> OBS[Feedback rules<br/>MovementObservation]
  M --> SC[Experimental score]
  OBS --> SES[Session entity]
  SC --> SES
  SER --> SES
  SES --> IDB[(IndexedDB<br/>sessions / videos / kv)]
  IDB --> DASH[Results, dashboard, compare, report]
  IDB --> EXP[CSV / JSON / annotated video / print]
```

Frames that are not measurable are stored in the series as `null`; values are never interpolated.

## 3. Modules

| Path | Responsibility |
|---|---|
| `src/types/index.ts` | Data model, `SCHEMA_VERSION`, `METRICS_VERSION` |
| `src/engine/pose/provider.ts` | `PoseProvider` interface; `selectSubject` (largest person first, then nearest hip centre) |
| `src/engine/pose/mediapipe.ts` | MediaPipe Pose Landmarker provider (VIDEO mode, `numPoses: 2`, GPU delegate with CPU fallback, self-hosted WASM and model) |
| `src/engine/pose/landmarks.ts` | 33-keypoint indices, side lookup, `toPx`, `suggestSide` |
| `src/engine/pose/filters.ts` | One Euro, EMA and pass-through filters; median, mean, sd, CV helpers |
| `src/engine/pose/synthetic.ts` | Seeded synthetic kinematic figure with known ground truth (demo + tests) |
| `src/engine/biomechanics/geometry.ts` | Vector helpers, `angleBetween`, `signedAngle`, `angle3`, `inclinationFromVertical` |
| `src/engine/biomechanics/signals.ts` | Signal catalogue and `computeSignals` |
| `src/engine/quality/quality.ts` | Per-frame quality (`assessFrame`) and capture grade (`gradeCapture`) |
| `src/engine/repetitions/repCounter.ts` | Repetition finite-state machine |
| `src/engine/session/analyzer.ts` | `SessionAnalyzer`: streaming orchestration, calibration, jump gate, hold metrics, session metrics |
| `src/engine/session/build.ts` | `composeSession`, `refreshDerived`, `analyzeFrames` |
| `src/engine/feedback/rules.ts` | Rule-based observations (`generateObservations`, `FEEDBACK_RULES`) |
| `src/engine/scoring/mqs.ts` | Experimental Movement Quality Score |
| `src/engine/analytics/analytics.ts` | `comparable`, `trend`, `adherence`, `bilateral` |
| `src/features/capture/CameraCapture.tsx` | `getUserMedia` loop, wake lock, optional local recording, camera error states |
| `src/features/capture/VideoCapture.tsx` | File decoding by seeking, 5-minute limit, optional keep-video |
| `src/features/capture/DemoCapture.tsx` | Plays synthetic frames through the same analyzer |
| `src/features/capture/common.tsx` | HUD, frame-issue messages, beep |
| `src/services/db.ts` | IndexedDB (`remotion-ai`: `sessions`, `videos`, `kv`), import, `wipeAll` |
| `src/services/export.ts` | Repetitions CSV, sessions CSV, JSON export |
| `src/services/videoExport.ts` | Annotated video via canvas + `MediaRecorder` (MP4 when supported, otherwise WebM) |
| `src/data/exercises.ts` | 21 `ExerciseDefinition` entries |
| `src/data/references.ts`, `evidence.ts`, `muscles.ts` | Bibliography, evidence matrix, educational anatomy |
| `src/pages/*` | Landing, Onboarding, Exercises, Session, Results, Dashboard, Compare, Plan, Report, Settings, About, Science |
| `public/sw.js` | Service worker: network-first shell, cache-first for `/models/` and `/wasm/`, same-origin GET only |
| `scripts/copy-wasm.mjs` | Copies the MediaPipe WASM runtime into `public/wasm` (runs before `dev` and `build`) |
| `scripts/fetch-models.mjs` | Re-downloads the pose models and checks their SHA-256 |

## 4. Architecture Decision Records

### ADR-1 — Static site, no backend
**Decision.** Ship a static bundle. Routing uses `HashRouter` and Vite's `base: './'`.
**Why.** Deep links and assets work under any sub-path of a static host such as GitHub Pages; movement and health data never leave the device. The CSP in `index.html` restricts `connect-src` to `'self'`, `blob:` and `data:`.
**Consequence.** No accounts, no sync between devices; sharing is by explicit export.

### ADR-2 — MediaPipe Pose Landmarker as first provider, behind `PoseProvider`
**Decision.** Use MediaPipe Pose Landmarker (BlazePose GHUM) through `@mediapipe/tasks-vision`, with the WASM runtime and `.task` models served from the app's own origin. All other code depends only on the `PoseProvider` interface.
**Why.** It outputs 33 keypoints including heel and foot index, which the ankle signals require; it is Apache-2.0; it can be fully self-hosted.
**Alternatives considered (design-time comparison from public documentation — these are not benchmarks we ran).**

| Option | Keypoints | Note |
|---|---|---|
| MoveNet | 17 (COCO) | No heel or toe keypoints |
| YOLO-Pose | 17 | Ultralytics weights are AGPL-3.0 |
| ONNX Runtime Web / TensorFlow.js | — | Runtimes, not models; possible hosts for a future provider |

**Consequence.** Heel and forefoot points are the least stable of the model; this is surfaced as a limitation rather than hidden.

### ADR-3 — Inference on the main thread
**Decision.** `detectForVideo` is called on the main thread from the capture components.
**Consequence.** UI and inference share a thread. Moving inference to a Web Worker is future work (see `ROADMAP.md`); it is not implemented.

### ADR-4 — Relative change from a calibrated baseline
**Decision.** Exercises report the primary signal minus its value at a calibrated still posture, multiplied by the exercise direction.
**Why.** A 2D geometric angle between image points is not a clinical joint angle. Relative change removes constant offsets from camera placement and landmark bias.
**Consequence.** The app never reports absolute "degrees of dorsiflexion". No measurement exists without calibration.

### ADR-5 — One Euro filter on landmarks, raw signal preserved
**Decision.** Filter each landmark's x and y with a One Euro filter (default `minCutoff` 1.5 Hz, `beta` 0.05) before computing signals; also compute the signal from unfiltered landmarks and store both series.
**Why.** Adaptive cut-off gives low jitter at rest and low lag during movement. Any filter attenuates peaks, so the raw series stays available for inspection. EMA and "none" are selectable in Settings.

### ADR-6 — Rule-based feedback, no generative model
**Decision.** Observations come from explicit rules in `feedback/rules.ts`; each carries its metric, rule, threshold, value, evidence and confidence.
**Why.** Explainability and predictable wording. Rules describe what was measured against goals the user configured; they do not tell the user to increase range, load or speed.

### ADR-7 — Video analysis by seeking to real media timestamps
**Decision.** Recorded video is sampled by setting `video.currentTime` in steps of 1/30 s and waiting for `seeked`; the frame timestamp is the media time.
**Why.** Duration and tempo are preserved regardless of the file's frame rate or of processing speed. Files the browser cannot decode are reported as errors. Maximum length: 300 s.

### ADR-8 — Synthetic generator for demo and tests
**Decision.** A seeded 2D articulated figure produces 33-landmark frames with known amplitudes. The demo and the unit tests push those frames through the real analyzer.
**Consequence.** Demo sessions are stored with `synthetic: true`, labelled in the UI and exports, excluded from adherence, and never compared with real sessions. Passing tests show the software behaves as specified on synthetic input; they say nothing about accuracy on people.

### ADR-9 — Videos stored only on opt-in
**Decision.** By default no video is recorded or stored. A video is saved to the `videos` store only when `keepVideos` is on (camera) or the per-file checkbox is ticked (video analysis). Imported sessions always get `hasVideo: false`.

### ADR-10 — `metricsVersion` gates comparability
**Decision.** Every session stores `METRICS_VERSION`. `comparable()` rejects pairs that differ in exercise, side, metrics version or synthetic flag, that include a manual log, or where either capture is graded `poor`.
**Consequence.** Trends blank out non-comparable sessions instead of plotting them. Any change to a metric definition, filter default or repetition rule must bump `METRICS_VERSION`.

## 5. Extending to other joints

1. Add the new id to `SignalId` and, if needed, a unit to `SignalUnit` in `src/types/index.ts`.
2. Implement the geometry in `computeSignals` and add a label in `SIGNALS` (`signals.ts`). If new landmarks are needed (e.g. elbow, wrist), extend `JointName` and `SIDE_INDEX` in `landmarks.ts` and the `requiredLandmarks` union.
3. Add an `ExerciseDefinition` in `src/data/exercises.ts`: view, required landmarks, mode, primary signal and direction, secondary signals, compensation rules, defaults, limitations, references and an honest `status`.
4. For automated tests and the demo, add a kinematic script and nominal amplitude in `synthetic.ts` and reference it through `synth`.
5. Add the definition text in `SciencePage.tsx` and document the signal in `docs/BIOMECHANICS.md`.
6. Bump `METRICS_VERSION` if an existing definition changed.

The analyzer, rep counter, feedback rules, scoring, storage and UI are generic over `ExerciseDefinition` and need no change for a new reps or hold exercise.

## 6. Future sensor integration (not implemented)

IMU or EMG devices are not supported today. The intended seam is the provider layer: an additional provider would deliver timestamped samples alongside `PoseFrame`, and new signals would be registered like any other. This would require extending the frame type and the analyzer input, plus a new `METRICS_VERSION`. Listed as planned work in `ROADMAP.md`.
