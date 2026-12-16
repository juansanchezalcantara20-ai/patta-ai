# Model card — pose estimation in ReMotion AI

ReMotion AI does **not** train a model. It uses a third-party pose model and a deterministic, rule-based analysis layer on top of it. This card describes both.

## 1. Pose model (third party)
| | |
|---|---|
| Model | MediaPipe Pose Landmarker — BlazePose GHUM 3D (Google) |
| Variants shipped | `pose_landmarker_full.task` (default) and `pose_landmarker_lite.task`, float16 |
| Runtime | `@mediapipe/tasks-vision` 1.4.0, WebAssembly, GPU delegate with CPU fallback, `VIDEO` running mode, up to 2 poses |
| Output | 33 body landmarks per person (normalised x, y, relative z, visibility), including heel (29/30) and foot index (31/32) |
| Licence | Apache-2.0 (package and model, per Google's model card) |
| Integrity | SHA-256 pinned in `scripts/fetch-models.mjs`; files are redistributed unmodified and served from the app's own origin |
| Intended use per Google's model card | Fitness / AR style applications; **not intended for human life-critical decisions** |

Refer to Google's BlazePose GHUM 3D model card for training data, fairness evaluation and known limitations of the model itself. We have not re-evaluated it.

## 2. How ReMotion AI uses it
- Only **2D image coordinates** (converted to pixels, aspect-ratio correct) and the **visibility** score are used. The monocular `z` estimate is ignored for measurement.
- The subject is chosen as the largest, most central detected pose; the user selects the body side.
- Landmarks are smoothed (One Euro filter by default); raw signals are stored next to filtered ones.
- A frame is measurable only if every landmark the exercise requires has visibility ≥ 0.5, lies inside the frame, and the limb spans ≥ 15 % of the shorter image side. Otherwise nothing is measured for that frame, and after 1.5 s the session reports that it cannot measure.

## 3. Analysis layer (this project)
Deterministic geometry and state machines — see [BIOMECHANICS.md](BIOMECHANICS.md). No learned parameters. Thresholds are **engineering defaults**, configurable per exercise, and not clinically derived.

## 4. Evaluation status (honest summary)
| What | Status |
|---|---|
| Geometry, filters, rep state machine, scoring, analytics | Unit-tested against known values and synthetic kinematic sequences ([TEST_REPORT.md](TEST_REPORT.md)) |
| Real model loads and runs in the browser on both routes (uploaded video, live camera stream) | Verified in headless Chromium with a video made from a single still photograph of a standing person |
| Angle accuracy on real people vs. goniometer / inclinometer / motion capture | **Not evaluated** |
| Repetition counting on real exercise videos with manual annotation | **Not evaluated** |
| Performance (FPS, latency, memory) on phones | **Not measured** |
| Fairness across body types, skin tones, clothing, footwear, lighting | **Not evaluated** by this project |

## 5. Known limitations
- Foot landmarks (heel, toe) are the least stable outputs of general-purpose body pose models; small feet-in-frame, shoes, socks, resistance bands and floor contact degrade them.
- A 2D projected angle changes with camera position; out-of-plane rotation is indistinguishable from joint motion. The app mitigates this with a required view and a calibrated baseline, but cannot remove it.
- Inversion/eversion are rear-foot motions that body landmarks cannot resolve reliably. These exercises are marked **experimental**; our own test demonstrates the signal is not reliable under realistic landmark noise.
- Published studies of markerless pose estimation report useful agreement for large sagittal joints (hip, knee) and notably weaker agreement at the ankle. See [EVIDENCE_MATRIX.md](EVIDENCE_MATRIX.md).

## 6. Out-of-scope uses
Diagnosis, treatment decisions, return-to-sport or discharge decisions, fall-risk assessment, unsupervised progression of load, and any safety-critical use.
