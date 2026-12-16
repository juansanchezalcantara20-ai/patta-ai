# Roadmap

Everything on this page is **planned, not implemented**. Items carry no dates or commitments, and order may change. What exists today is listed in [CHANGELOG.md](CHANGELOG.md).

ReMotion AI is experimental and is not a medical device. Until the first two items below are done, no claim about measurement accuracy or clinical usefulness can be made.

## Near term

| Item | Why | Status |
|---|---|---|
| Real-subject validation study against a goniometer / inclinometer | The app has never been compared with clinical instruments or real subjects; automated tests use synthetic sequences only | Planned, not implemented |
| Physiotherapist review of feedback rules, thresholds, exercise texts and safety wording | Current thresholds and score weights are engineering defaults, not clinically derived | Planned, not implemented |
| Pose inference in a Web Worker | Inference currently runs on the main thread and shares it with the UI | Planned, not implemented |
| Foot-specific model or visual markers for inversion / eversion | Rearfoot motion is not reliably measurable with 33 body landmarks; these exercises are experimental today | Planned, not implemented |
| PWA polish (install experience, icons, offline behaviour) | A manifest and a minimal service worker exist; the installed experience is basic | Planned, not implemented |

## Later

| Item | Notes | Status |
|---|---|---|
| Other joints: knee, hip, shoulder and beyond | The engine is generic over exercise definitions; each joint needs new signals, exercise definitions, synthetic scripts and its own limitations review (see "Extending to other joints" in `docs/ARCHITECTURE.md`) | Planned, not implemented |
| Additional pose providers | The `PoseProvider` interface allows other models or runtimes; none besides MediaPipe exists today | Planned, not implemented |
| IMU and EMG sensor providers | Would add data that a camera cannot give. Requires extending the frame type and analyzer input | Planned, not implemented |

## Not planned

- Diagnosis, exercise prescription or automatic progression of exercises.
- A backend, user accounts or cloud storage of health data.
- Generative-model feedback.

## How to help

See [CONTRIBUTING.md](CONTRIBUTING.md). Reviews from physiotherapists and biomechanics researchers are especially welcome; open an issue to discuss.
