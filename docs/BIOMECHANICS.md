# Biomechanics and signal processing

This document describes what the engine computes, exactly as implemented in `src/engine`. All thresholds are **engineering defaults, not clinically derived values**. The software is experimental, is not a medical device and has not been compared against goniometry, inclinometry or marker-based motion capture.

## 1. A geometric angle is not a clinical range of motion

Every signal is an image-plane estimate built from 2D landmarks of a monocular pose model. It differs from a clinical joint angle because:

- landmarks are model estimates of surface points, not palpated anatomical axes;
- the angle is the projection onto the image plane, so out-of-plane movement or a rotated camera changes the value;
- there is no joint coordinate system (the ISB recommendations describe 3D joint coordinate systems; these signals are not ISB angles).

For this reason exercises use the **change relative to a calibrated reference posture**, and the app does not report absolute joint ranges such as "degrees of dorsiflexion".

**Monocular z is not used.** The model's `z` output is carried in `PoseLandmark` but no signal reads it, it is not filtered, and it is not stored in `PoseTrack`.

## 2. Coordinates and aspect ratio

The model returns `x`, `y` normalised to 0..1 of image width and height. Normalised coordinates are anisotropic whenever width ≠ height, which would distort angles. `toPx` converts every landmark to pixels (`x·width`, `y·height`) before any geometry. Image `y` grows downwards.

Lengths used for normalisation, in pixels:

| Name | Definition |
|---|---|
| `shank` | distance knee–ankle |
| `leg` | distance hip–knee + `shank` |
| `trunk` | distance shoulder–hip |

## 3. Angle computation

| Function | Formula | Range | Notes |
|---|---|---|---|
| `angleBetween(u, v)` | `atan2(abs(u×v), u·v)` | 0..180° | Stable near 0° and 180°, unlike `acos` |
| `signedAngle(u, v)` | `atan2(u×v, u·v)` | −180..180° | Positive = clockwise on screen (y down) |
| `angle3(a, b, c)` | `angleBetween(a−b, c−b)` | 0..180° | Angle at vertex `b` |
| `inclinationFromVertical(from, to)` | `angleBetween(to−from, (0,−1))` | 0..180° | 0 = segment pointing straight up in the image |

Zero-length vectors (norm < 1e-9) return `null`. A `null` or non-finite signal is recorded as `null`, never replaced by a guess.

## 4. Signals

"Selected side" means the side chosen for the session. Sign convention is given for the raw signal; each exercise then multiplies the change from baseline by its `direction` (+1 or −1) so that the intended movement is positive.

| Signal | Unit | Definition and formula | Raw sign convention | Plane / view | Assumptions | Main error sources |
|---|---|---|---|---|---|---|
| `ankle_angle` | deg | Unsigned angle between shank vector (ankle→knee) and foot vector (heel→toe) | About 90° at neutral; decreases with dorsiflexion, increases with plantarflexion | Sagittal / side view | Foot and shank lie in the image plane | Heel and toe keypoint instability, footwear, leg rotation, camera not side-on |
| `knee_flexion` | deg | `180 − angle3(hip, knee, ankle)` | 0 = straight leg; increases with flexion | Sagittal | Thigh and shank in the image plane | Out-of-plane knee motion, hip keypoint under clothing |
| `hip_flexion` | deg | `180 − angle3(shoulder, hip, knee)` | 0 = trunk and thigh aligned | Sagittal | Trunk and thigh in the image plane | Shoulder used as trunk proxy; spinal flexion is not separated |
| `trunk_lean` | deg | Sagittal: `inclinationFromVertical(hip, shoulder)`. Frontal: same from mid-hip to mid-shoulder | Unsigned; 0 = upright in the image | Sagittal or frontal | Image vertical equals true vertical | Tilted camera, unsigned (direction of lean not reported) |
| `shank_incl` | deg | `inclinationFromVertical(ankle, knee)` | Unsigned; 0 = shank vertical in the image | Sagittal | Level camera | Camera roll adds directly to the absolute value |
| `heel_rise` | % shank | `(toe.y − heel.y) / shank × 100` | Positive when the heel is higher in the image than the toe | Sagittal | Fixed camera; shank length stable in the image | Toe/heel keypoint noise, foreshortening of the shank |
| `toe_rise` | % shank | `(heel.y − toe.y) / shank × 100` | Positive when the toe is higher than the heel | Sagittal | As above | Forefoot keypoint is the least stable |
| `foot_frontal` | deg | `signedAngle(knee→ankle, heel→toe)` | Signed; positive = clockwise on screen | Frontal / front view | Foot vector visible from the front | Experimental: the projected foot vector is very short, so noise dominates. Unit tests assert that it is **not** reliable under realistic landmark noise |
| `sway_x` | % leg | Trunk centroid `c` = midpoint of mid-shoulder and mid-hip. `(c.x − ankle.x) × s / leg × 100`, `s = +1` for right, `−1` for left | Positive = centroid medial to the selected ankle | Frontal | Fixed camera, subject facing it | Visual trunk displacement only; **not** centre of pressure |
| `hip_height` | % trunk | `−hip.y / trunk × 100` | Increases as the hip moves up in the image | Sagittal or frontal | Fixed camera. Normalised by trunk length because the leg foreshortens when the knee flexes toward the camera | Any camera movement; trunk length change with lean |
| `knee_frontal` | % leg | Signed perpendicular distance of the knee from the hip→ankle line, divided by `leg` | Signed by the 2D cross product (side-dependent) | Frontal | Leg roughly in the frontal plane | A 2D projection, not a clinical valgus angle; hip rotation and knee flexion project as deviation |

Reference posture for all signals: the calibrated still posture (section 5). Bilateral landmarks (the opposite shoulder and hip) are required for `sway_x` and frontal `trunk_lean`.

## 5. Calibration (`auto_static_median`)

Implemented in `SessionAnalyzer.calibrate`:

1. Each valid frame's filtered signals are appended to a buffer and the status becomes `calibrating`.
2. The primary signal must be still: the 10th–90th percentile range of the buffered primary values must not exceed `startThreshold`. If it does, the buffer restarts from the current frame.
3. Calibration completes when the buffer spans at least `calibrationMs` (1500 ms) and holds at least 5 frames.
4. The baseline of every wanted signal (primary + secondary) is the **median** over the buffer.
5. If no measurable frame arrives for more than `haltMs` (1500 ms) before calibration completes, the buffer is cleared.

`recalibrate()` discards the baseline; the next still window becomes the new reference (the "Recalibrate" button in live camera mode). Without a calibration no repetition, hold or relative value is produced, and the only observation is `no_calibration`.

Relative value: `rel = direction × (filtered − baseline)`. The raw series is `direction × (raw − baseline)` using the same baseline.

## 6. Frame quality and capture grade

Per frame (`assessFrame`), using only the landmarks the exercise requires (plus the opposite side when `bilateralLandmarks` is set):

| Issue | Condition | Default |
|---|---|---|
| `no_person` | no landmarks or fewer than 33 | — |
| `low_visibility` | minimum visibility of required landmarks < `minVisibility` | 0.5 (user-adjustable 0.3–0.9) |
| `out_of_frame` | any required landmark within `margin` of an image edge | 0.01 |
| `too_small` | extent of required landmarks (larger axis, px) / shorter image side < `minLegFraction`, when ≥ 3 landmarks are required | 0.15 |

A frame is valid only with no issues. Frame confidence is the mean visibility of the required landmarks. A valid frame whose primary signal is `null` is also treated as not measurable.

Capture grade (`gradeCapture`), reported separately from execution quality:

| Grade | Condition |
|---|---|
| `poor` | coverage < 0.7 **or** mean confidence < 0.5 **or** fps < 8 |
| `fair` | otherwise, coverage < 0.9 **or** mean confidence < 0.7 **or** fps < 15 |
| `good` | none of the above |

`reasons` lists `coverage`, `confidence`, `fps` (at the `fair` thresholds) and `discarded_reps`. Coverage = valid frames / total frames. With a `poor` grade no score is computed.

Status `low_confidence`: no measurable frame for more than 1500 ms; counted in `lowConfidenceEvents`.

## 7. Jump (outlier) gating

`isJump` compares the required landmarks with the previous quality-valid frame when it is at most 120 ms older:

- scale = max(5 % of frame height, vertical extent, horizontal extent of the required landmarks), in px;
- a jump is flagged if any required landmark moved more than `0.35 × scale`.

The first and second consecutive jump frames are marked invalid and counted in `discardedJumps`. On the third consecutive jump the new position is accepted and all landmark filters are reset.

## 8. Temporal filters

Filters run on landmark `x` and `y` (66 scalar filters); visibility and `z` are untouched. Signals are computed twice per frame, from raw and from filtered landmarks, and both series are stored.

| Filter | Parameters used | Pros | Cons / effect on peaks and lag |
|---|---|---|---|
| One Euro (default) | `minCutoff` 1.5 Hz, `beta` 0.05, derivative cut-off 1.0 Hz; time-aware (uses frame timestamps) | Adaptive cut-off: low jitter when still, low lag when moving | Slight attenuation of very fast reversals. The unit test on a synthetic 0.5 Hz, 20° sine at 30 Hz requires the filtered peak to stay above 18.5° |
| EMA | `alpha = clamp(minCutoff / 5, 0.05, 1)`; 0.3 at the default setting; not time-aware | Trivial and predictable | One alpha means either visible jitter or systematic lag and peak under-estimation; behaviour depends on frame rate |
| None | pass-through | No lag, no attenuation | Jitter goes straight into thresholds and velocity |

`minCutoff` is adjustable in Settings (0.5–5 Hz). Lower cut-off means a smoother signal, more lag and slightly lower peaks. The filter configuration is stored with each session.

## 9. Repetition state machine

Input: `rel` (movement always positive). Configuration: `startThreshold`, `minAmplitude`, `hysteresis`, `minRepMs` from the exercise parameters, and `maxGapMs = 500`. End threshold = `startThreshold / 2`.

```
idle   -- v ≥ start ---------------------------------> out
out    -- v ≤ peak − hysteresis ---------------------> return   (turn point = peak)
out    -- v ≤ end -----------------------------------> idle     (rep recorded)
return -- v ≤ end -----------------------------------> idle     (rep recorded)
return -- v ≥ trough + hysteresis, large drop -------> out      (rep recorded: no_full_return; new rep starts at the trough)
return -- v ≥ trough + hysteresis, small drop -------> out      (same rep continues: pause or ripple)
any    -- tracking gap > maxGapMs -------------------> idle     (rep discarded: tracking_lost)
```

| Rule | Implementation |
|---|---|
| Start | The last sub-threshold sample before the crossing is kept as the first sample, so `startT` slightly precedes the crossing |
| Large drop | `peak − trough ≥ 0.4 × peak` **and** `≥ 2 × hysteresis` |
| Tracking loss | While not idle, more than 500 ms without a valid sample ends the rep with `discarded: 'tracking_lost'`. Shorter gaps are tolerated |
| Minimum duration | A non-discarded rep shorter than `minRepMs` is dropped silently (counted internally, not stored) |
| Completeness | `low_amplitude` if peak < `minAmplitude`; `no_full_return` as above; otherwise complete |
| End of capture | A repetition still in progress is not counted (`flush`) |

Per-repetition values: `amplitude` = peak; `rom` = max − min inside the rep; `outMs` = peak − start; `returnMs` = end − peak; `holdMs` = time between consecutive samples both within `hysteresis` of the peak; `peakVelocity` = max |Δv/Δt| in units per second; `meanConfidence` = mean frame confidence.

Default parameters: `startThreshold` 4, `minAmplitude` 8, `hysteresis` 2.5, `minRepMs` 500 (per-exercise overrides are in `EXERCISE_CATALOG.md`).

## 10. Compensation rules

After each repetition, for every `CompensationRule` of the exercise, the maximum absolute change from baseline of the rule's secondary signal inside `[startT, endT]` is compared with the rule threshold. If it is exceeded, `{id, value, threshold}` is attached to the repetition. `compensationRate` = evaluable reps with at least one compensation / evaluable reps. Observations word these as "possible compensatory movement".

## 11. Hold-mode metrics

Used by exercises whose mode is `hold` (primary signal `sway_x`). Samples are collected from the first calibrated, measurable frame.

| Metric | Calculation |
|---|---|
| `durationMs` | last sample time − first sample time |
| `swayRms` | root mean square of `rel` about its mean |
| `swayRange` | max − min of `rel` |
| `swayPath` | sum of abs(Δrel) between consecutive samples |
| `lossEvents` | sample where `abs(rel) > swayLossThreshold`, at most one event per 1000 ms |
| `longestStableMs` | longest interval with no sample above `swayLossThreshold` and no gap > 500 ms |

Default `swayLossThreshold`: 8 % of leg length (12 for `reach`). Fewer than two samples yields zeros.

## 12. Session metrics

Computed over evaluable (non-discarded) repetitions; tempo and excursion statistics use **complete** repetitions only: `tempoMeanMs`, `tempoCv`, `romMean`, `romMax`, `romMin`, `romCv`, `amplitudeMean`. CV = sample standard deviation / |mean|, `null` with fewer than two values. `fps = (frames − 1) × 1000 / duration`.

## 13. Feedback rules and score

Rule constants (`FEEDBACK_RULES`): tempo flagged fast below 0.75 × target tempo; excursion variability reviewed above CV 0.20; tempo variability above CV 0.25; self-reported pain ≥ 7 raises a stop-and-consult safety observation; pain after − before ≥ 2 raises a safety observation. Goal-based observations appear only when the corresponding target is configured.

The Movement Quality Score is experimental and expresses compliance with configured goals; its default weights are editable and not clinically derived.

| Mode | Component | Value (0..1) | Default weight |
|---|---|---|---|
| reps | completion | complete / total | 25 |
| reps | range | min(1, amplitudeMean / targetRom); omitted without target | 25 |
| reps | tempo | 1 − abs(tempoMean − target) / target; omitted without target | 15 |
| reps | consistency | 1 − CV(rom) / 0.30 | 20 |
| reps | control | 1 − compensationRate | 15 |
| hold | stability | 1 − swayRms / swayLossThreshold | 50 |
| hold | duration | longestStable / targetHold; omitted without target | 50 |

Total = weighted mean of available components × 100. Not evaluable when the capture grade is `poor`, with fewer than 3 repetitions, with a hold shorter than 3000 ms, or for manual logs. No component rewards exceeding the range goal or moving faster.

## 14. What is not measured

Force, load, band resistance, plantar pressure, centre of pressure, muscle activation, ligament status, and SEBT reach distance. Inversion and eversion are kept experimental because rearfoot motion cannot be measured reliably with 33 body landmarks.
