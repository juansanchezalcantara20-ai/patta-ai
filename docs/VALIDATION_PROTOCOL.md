# Validation protocol

This protocol separates three things that must never be confused:

1. **Software verification** — does the code compute what it says? (automated, done)
2. **Technical validation** — do the estimates agree with a reference on real people? (planned, not done)
3. **Clinical validation** — does using the tool help patients or clinicians? (out of scope for this release)

Synthetic tests are evidence for level 1 only. Current results are in [TEST_REPORT.md](TEST_REPORT.md).

## Level 1 — Software verification (automated, reproducible)
Run `npm test` and `npm run test:e2e`.

| Area | Method | Acceptance criterion | How it was set |
|---|---|---|---|
| Angle maths | Known vectors (0°, 45°, 90°, 180°), degenerate/zero-length segments, sign convention | Exact to 1e-6; degenerate → `null`, never a number | Mathematical identity |
| Coordinate conversion | Same motion rendered in portrait and landscape frames | Same amplitudes | Aspect-ratio invariance is a correctness property |
| Filters | Step and noise inputs for One Euro and EMA | Noise reduced; converges to input | Property of the filter |
| Calibration & relative change | Synthetic sequences with camera roll | Shank–foot change unaffected by roll | Relative angle is roll-invariant by construction |
| Repetition counting | Synthetic sequences per exercise and side: complete, low-amplitude, no-return, pauses with ripple, slow, fast, spikes, dropouts, 12 fps | Exact count on clean-with-noise sequences; ±1 under heavy noise | Counting errors on clean input are bugs; ±1 chosen as the tolerable degradation bound |
| Amplitude | Generator ground truth vs. measured, landmark noise σ = 0.15 % of image height | MAE < 2 units (° or % of segment) | Engineering target: below the smallest default `minAmplitude` step; **not** a clinical threshold |
| Occlusion | Foot landmarks hidden during a repetition | Repetition discarded, not invented | Product rule |
| No subject | Empty frames | No metrics, score "not evaluable" | Product rule |
| Experimental engines | Inversion/eversion with realistic noise | Test asserts they are **not** reliable (guards against silently promoting them) | Honesty guard |
| End-to-end | Playwright: onboarding, plan gating, demo → results → exports → dashboard → compare, video export, permission denied, wipe | All pass | Functional requirements |
| Privacy | Request interception on every page | Zero requests to other origins | Privacy requirement |
| Accessibility | axe-core, WCAG 2.0/2.1/2.2 A and AA rule tags, light and dark | No serious or critical violations | Automated subset of WCAG; manual audit still required |
| Real model smoke test | Real MediaPipe model on a video file and on a camera stream | Person detected, calibration reached, session saved, duration preserved | Integration check only |

## Level 2 — Technical validation on real movement (planned)
Requires consenting participants and ethics-appropriate handling of video. Nothing below has been executed.

**Design.** Adults performing the prioritised exercises (dorsiflexion, plantarflexion, resisted DF/PF, heel raises, step up/down). Record each trial simultaneously with (a) the app and (b) a reference.

**References, in increasing rigour.**
- Manual annotation of repetition start/peak/end by two independent raters on the video.
- Manual angle annotation of selected frames (e.g. with Kinovea) by two raters.
- Digital inclinometer / goniometer readings at end range.
- Marker-based motion capture or IMUs where a lab is available.

**Factors to vary.** Camera view and distance; lighting; device (at least one mid-range Android phone, one iPhone, one laptop); barefoot / sock / shoe; clothing covering the ankle; body size; band present or absent.

**Metrics.**
| Metric | Definition |
|---|---|
| Angular MAE / RMSE | vs. reference, per exercise and condition |
| Bland–Altman bias and limits of agreement | vs. reference |
| Count error | \|app count − annotated count\| per set |
| Event precision / recall | A detected repetition matches an annotated one if peaks are within 0.5 s |
| Landmark coverage | Fraction of frames measurable |
| Test–retest consistency | ICC and SEM between two sessions on the same day |
| FPS and end-to-end latency | per device |

**Proposed acceptance targets (to be confirmed with physiotherapists before the study).** Count error ≤ 1 per set in ≥ 90 % of sets; event recall and precision ≥ 0.9; coverage ≥ 90 % under the recommended setup; ≥ 15 FPS on a mid-range phone. For angles no pass/fail target is fixed in advance: the study will report the agreement obtained and the app's wording will be adjusted to what the data support. If an exercise does not reach the targets it is downgraded to *experimental*.

**Reporting.** All results, including failures, are published in `docs/TEST_REPORT.md` with the conditions tested. No participant video is committed to the repository.

## Level 3 — Clinical review (prerequisite for any care use)
Before any real care use: review of exercise content, warnings, feedback rules and wording by licensed physiotherapists; usability testing with patients; and an assessment of whether the product falls under medical-device regulation in the target jurisdiction.
