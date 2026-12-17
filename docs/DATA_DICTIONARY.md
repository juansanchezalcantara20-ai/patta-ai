# Data dictionary

Field-level documentation of the entities in `src/types/index.ts`, with how each value is produced in the code.

> Experimental software, not a medical device. Values are 2D image-plane estimates or self-reports. Thresholds are engineering defaults.

## Conventions

**Sensitivity**: `none` · `personal` (can relate to an identifiable person or their device use) · `sensitive-health` (health-related data about the user).

**Retention** — nothing is uploaded; there is no server.

| Code | Meaning |
|---|---|
| IDB | Stored in the browser's IndexedDB database `remotion-ai` until the user deletes the session or uses "Delete all local data" |
| LS | Stored in `localStorage` under `remotion.prefs.v1` until the user deletes all local data or clears site data |
| Video | Stored in IndexedDB store `videos` **only** when the user opted in; deleted with its session, by "Delete video only", or by deleting all data |
| Static | Part of the application source; not user data |
| Transient | In memory during a capture; not stored |

Exports (CSV, JSON, printable report, annotated video) are files the user creates explicitly; once downloaded they are outside the app's control.

**Units**: `u` = unit of the exercise's primary signal (`deg`, `pct_shank`, `pct_leg` or `pct_trunk`); ms = milliseconds of capture time (real media time).

## UserPreferences

Origin: Settings and onboarding; defaults in `src/i18n/index.tsx`. Retention: LS for every field.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `lang` | UI language | `'es' \| 'en'` | — | user; first run from browser language | `en` if `navigator.language` starts with "en", else `es` | — | none | LS |
| `theme` | Colour theme | `'light' \| 'dark' \| 'system'` | — | user | default `system` | — | none | LS |
| `onboarded` | Onboarding completed | boolean | — | onboarding | set on finish | required `true` before any session screen | none | LS |
| `consentAt` | When the three consent boxes were accepted | ISO string \| null | — | onboarding | `new Date().toISOString()` | null until onboarding | personal | LS |
| `sound` | Beep when a repetition completes | boolean | — | user | default `false` | — | none | LS |
| `model` | Pose model variant | `'lite' \| 'full'` | — | user | default `full` | — | none | LS |
| `filter` | Landmark filter config (see Session.filter) | object | Hz for `minCutoff` | user | default One Euro 1.5 / 0.05 | `minCutoff` slider 0.5–5 | none | LS |
| `keepVideos` | Store session videos locally | boolean | — | user | default `false` | — | personal | LS |
| `defaultSide` | Preselected body side | `'left' \| 'right'` | — | user | default `right` | — | personal | LS |
| `scoreWeights` | Weights of the experimental score | `Record<string, number>` | — | user | default `DEFAULT_WEIGHTS` | ≥ 0 | none | LS |
| `minVisibility` | Minimum landmark visibility for a measurable frame | number | 0..1 | user | default 0.5 | slider 0.3–0.9 | none | LS |

## ExerciseDefinition

Static catalogue entry (`src/data/exercises.ts`). Sensitivity `none`, retention Static, no nulls unless stated.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `id` | Stable key, referenced by sessions and plan | string | — | source | — | unique | none | Static |
| `category` | `mobility`, `strength`, `functional`, `balance` | enum | — | source | — | — | none | Static |
| `name`, `goal`, `description`, `equipment`, `startPosition`, `movement`, `joints`, `compensationsText`, `limitations`, `warnings` | Bilingual texts | `L10n` (`{es, en}`) | — | source | — | — | none | Static |
| `muscles` | Associated anatomy ids (educational; not "measured as active") | string[] | — | source | keys of `src/data/muscles.ts` | — | none | Static |
| `view` | Required camera view | `'sagittal' \| 'frontal'` | — | source | — | — | none | Static |
| `requiredLandmarks` | Joints that must be visible on the selected side | joint name[] | — | source | mapped to landmark indices | — | none | Static |
| `bilateralLandmarks` | Also require the same joints on the other side | boolean? | — | source | — | optional | none | Static |
| `mode` | `reps`, `hold` or `manual` | enum | — | source | — | — | none | Static |
| `primary` | Measured signal, direction (+1 / −1) and unit | object \| null | — | source | — | null for manual-only | none | Static |
| `secondary` | Additional signals recorded | `SignalId[]` | — | source | — | may be empty | none | Static |
| `compensations` | Rules: `{id, signal, threshold, label}` | array | threshold in the signal's unit | source | compared with max abs. change from baseline per rep | may be empty | none | Static |
| `references` | Bibliography keys | string[] | — | source | keys of `references.ts` | — | none | Static |
| `status` | `engine_tested_synthetic`, `experimental`, `manual_only` | enum | — | source | — | — | none | Static |
| `defaults` | Default `ExerciseParams` | object | — | source | — | — | none | Static |
| `synth` | Script name for the synthetic generator | string | — | source | — | empty for manual-only | none | Static |

## ExerciseParams

Stored inside `Session.params` (IDB) and partially inside `PlanItem.params`. Detection thresholds are engineering defaults; goals are entered by the user as given by their professional.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `startThreshold` | Amplitude that starts a repetition; also the stillness tolerance for calibration | number | u | default / user | end threshold = half of it | UI min 0.5 | none | IDB |
| `minAmplitude` | Peak needed for a complete repetition | number | u | default / user | — | UI min 1 | none | IDB |
| `hysteresis` | Band for turn detection | number | u | default / user | — | UI min 0.5 | none | IDB |
| `minRepMs` | Minimum repetition duration | number | ms | default | shorter reps are dropped | — | none | IDB |
| `targetRom` | Range goal | number \| null | u | user / plan | — | null = descriptive mode | sensitive-health | IDB |
| `targetReps` | Repetition goal | number \| null | count | user / plan | — | null allowed | sensitive-health | IDB |
| `targetSets` | Sets goal (stored; not used by the engine) | number \| null | count | default | — | null by default | sensitive-health | IDB |
| `targetTempoMs` | Tempo goal per repetition | number \| null | ms | user / plan (entered in s) | s × 1000 | null allowed | sensitive-health | IDB |
| `targetHoldMs` | Hold-time goal | number \| null | ms | user / plan (entered in s) | s × 1000 | null allowed | sensitive-health | IDB |
| `swayLossThreshold` | Sway considered a loss of position (hold) | number | % leg | default / user | — | UI min 2 | none | IDB |

## ExercisePlan / PlanItem

Stored in IndexedDB store `kv`, key `plan`. Real captures and manual logs are enabled only for exercises in a plan with `professionalConfirmed = true`.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `schemaVersion` | Schema of the plan record | number | — | system | `SCHEMA_VERSION` | — | none | IDB |
| `professionalConfirmed` | User attests the plan was indicated by a health professional | boolean | — | user | checkbox | default `false` | sensitive-health | IDB |
| `professionalName` | Optional name of the professional | string | — | user | free text | may be empty | personal | IDB |
| `updatedAt` | Last save | ISO string | — | system | set by `savePlan` | empty before first save | none | IDB |
| `items[].exerciseId` | Exercise in the plan | string | — | user | — | must exist in catalogue | sensitive-health | IDB |
| `items[].side` | Side to work | `'left' \| 'right' \| 'both'` | — | user | default `right` | — | sensitive-health | IDB |
| `items[].params` | Goal overrides merged over exercise defaults | `Partial<ExerciseParams>` | see above | user | `{...defaults, ...params}` at session start | may be empty | sensitive-health | IDB |
| `items[].weeklyFrequency` | Target days per week | number \| null | days/week | user | compared with distinct days in the last 7 days | null allowed | sensitive-health | IDB |
| `items[].note` | Professional instructions | string | — | user | free text | may be empty | sensitive-health | IDB |

## Session

One record per saved set. IndexedDB store `sessions`, key `id`, indexes `createdAt`, `exerciseId`.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `id` | Session key | string | — | system | `crypto.randomUUID()` or time+random fallback | unique | personal | IDB |
| `schemaVersion` | Record schema | number | — | system | `SCHEMA_VERSION` | import requires equality | none | IDB |
| `metricsVersion` | Metric methodology | string | — | system | `METRICS_VERSION` at analysis time | gates comparability | none | IDB |
| `createdAt` | Save time | ISO string | — | system | `new Date().toISOString()` | — | personal | IDB |
| `exerciseId` | Catalogue key | string | — | user | — | — | sensitive-health | IDB |
| `side` | Body side analysed | `'left' \| 'right'` | — | user | — | — | sensitive-health | IDB |
| `view` | Camera view | enum | — | exercise | copied from definition | — | none | IDB |
| `source` | `camera`, `video`, `demo`, `manual` | enum | — | user | — | — | none | IDB |
| `synthetic` | Landmarks came from the synthetic generator | boolean | — | system | `source === 'demo'` unless set explicitly | excluded from adherence; not comparable with real sessions | none | IDB |
| `setNumber` | Set index for the day | number | count | system | 1 + non-synthetic sessions of the same exercise on the same UTC date | — | sensitive-health | IDB |
| `params` | Parameters used | `ExerciseParams` | — | plan / user | — | — | sensitive-health | IDB |
| `model` | Pose model used | `ModelVersion` \| null | — | provider | — | null for demo and manual | none | IDB |
| `filter` | Filter used: `type`, `minCutoff`, `beta` | object | Hz for `minCutoff` | preferences | — | — | none | IDB |
| `calibration` | Reference posture | `Calibration` \| null | — | analyzer | — | null if never calibrated or manual | sensitive-health | IDB |
| `reps` | Repetitions, including discarded ones | `Repetition[]` | — | analyzer | — | empty for hold and manual | sensitive-health | IDB |
| `metrics` | Session summary | `SessionMetrics` | — | analyzer | — | manual: `repsTotal` = entered reps, rest 0/null | sensitive-health | IDB |
| `quality` | Capture quality | `QualityAssessment` \| null | — | analyzer | — | null for manual | none | IDB |
| `observations` | Rule-based observations | `MovementObservation[]` | — | feedback rules | re-derived when the self-report changes (`refreshDerived`) | empty for manual | sensitive-health | IDB |
| `score` | Experimental score | `QualityScore` \| null | — | scoring | — | null for manual | sensitive-health | IDB |
| `pain` | Self-report | `PainLog` | — | user | — | all fields optional | sensitive-health | IDB |
| `series` | Per-frame signal series | `SessionSeries` \| null | — | analyzer | — | null for manual; optional in JSON export | sensitive-health | IDB |
| `poseTrack` | Compact landmarks for replay | `PoseTrack` \| null | — | analyzer | — | null for manual; stripped from JSON export unless requested | sensitive-health | IDB |
| `hasVideo` | A video blob exists for this session | boolean | — | system | true if a blob was saved | forced `false` on export and import | personal | IDB |
| `therapistNote` | Free-text note | string | — | user | — | removed by "remove personal" export | sensitive-health | IDB |
| `manual` | Manual log `{reps, sets}` | object \| null | count | user | — | null for measured sessions; reps ≥ 0, sets ≥ 1 | sensitive-health | IDB |

Session video (not a field): `Blob` in store `videos`, keyed by session id. Camera recording or the original uploaded file. Sensitivity: sensitive-health (image of the person). Retention: Video.

## Repetition

Produced by `RepCounter`; compensations attached by the analyzer. Sensitivity `sensitive-health`, retention IDB (inside `Session.reps`).

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `index` | 1-based order | number | — | FSM | includes discarded reps | — | sensitive-health | IDB |
| `startT` | Start time | number | ms | FSM | last sub-threshold sample before `startThreshold` was crossed | — | sensitive-health | IDB |
| `peakT` | Time of maximum | number | ms | FSM | — | — | sensitive-health | IDB |
| `endT` | End time | number | ms | FSM | first sample ≤ start/2, or the trough for `no_full_return`, or last valid time on tracking loss | — | sensitive-health | IDB |
| `durationMs` | Duration | number | ms | FSM | `endT − startT` | must be ≥ `minRepMs` unless discarded | sensitive-health | IDB |
| `outMs` | Outbound phase | number | ms | FSM | `peakT − startT` | — | sensitive-health | IDB |
| `returnMs` | Return phase | number | ms | FSM | `endT − peakT` | — | sensitive-health | IDB |
| `holdMs` | Time near the peak | number | ms | FSM | sum of intervals with both samples ≥ peak − hysteresis | — | sensitive-health | IDB |
| `amplitude` | Peak change from baseline in the movement direction | number | u | FSM | max of filtered relative signal | — | sensitive-health | IDB |
| `rom` | Full excursion inside the rep | number | u | FSM | max − min | — | sensitive-health | IDB |
| `peakVelocity` | Maximum rate of change | number | u/s | FSM | max abs(Δv/Δt) × 1000 | — | sensitive-health | IDB |
| `complete` | Counted as complete | boolean | — | FSM | not discarded and no incomplete reason | — | sensitive-health | IDB |
| `incompleteReason` | `low_amplitude` or `no_full_return` | enum \| null | — | FSM | peak < `minAmplitude`; or new rep began before returning | null when complete or discarded | sensitive-health | IDB |
| `discarded` | `tracking_lost` | enum \| null | — | FSM | tracking gap > 500 ms inside the rep | discarded reps are excluded from metrics | sensitive-health | IDB |
| `meanConfidence` | Mean frame confidence in the rep | number | 0..1 | FSM | mean of sample confidences | — | none | IDB |
| `compensations` | Rules exceeded: `{id, value, threshold}` | array | signal's unit | analyzer | max abs. secondary change in `[startT, endT]` > threshold | may be empty | sensitive-health | IDB |

## SessionMetrics

Computed in `SessionAnalyzer.finalize`. "Evaluable" = not discarded. Sensitivity `sensitive-health`, retention IDB.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `repsTotal` | Evaluable repetitions | number | count | analyzer | count of non-discarded reps | manual: entered value | sensitive-health | IDB |
| `repsComplete` | Complete repetitions | number | count | analyzer | — | — | sensitive-health | IDB |
| `repsIncomplete` | Incomplete repetitions | number | count | analyzer | total − complete | — | sensitive-health | IDB |
| `durationMs` | Capture duration | number | ms | analyzer | last − first frame time | 0 with < 2 frames | none | IDB |
| `timeUnderMovementMs` | Time inside repetitions | number | ms | analyzer | sum of durations of evaluable reps | — | sensitive-health | IDB |
| `tempoMeanMs` | Mean repetition duration | number \| null | ms | analyzer | mean over complete reps | null with none | sensitive-health | IDB |
| `tempoCv` | Tempo variability | number \| null | ratio | analyzer | sd / abs(mean) over complete reps | null with < 2 | sensitive-health | IDB |
| `romMean`, `romMax`, `romMin` | Excursion statistics | number \| null | u | analyzer | over `rom` of complete reps | null with none | sensitive-health | IDB |
| `romCv` | Excursion variability | number \| null | ratio | analyzer | CV of `rom` | null with < 2 | sensitive-health | IDB |
| `amplitudeMean` | Mean peak amplitude | number \| null | u | analyzer | mean over complete reps | null with none | sensitive-health | IDB |
| `compensationRate` | Share of reps with a compensation | number \| null | 0..1 | analyzer | evaluable reps with ≥ 1 compensation / evaluable reps | null if no rules or no reps | sensitive-health | IDB |
| `hold` | Hold summary | `HoldSummary` \| null | — | analyzer | — | null unless mode is `hold` | sensitive-health | IDB |

## HoldSummary

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `durationMs` | Measured hold time | number | ms | analyzer | last − first calibrated measurable sample | 0 with < 2 samples | sensitive-health | IDB |
| `swayRms` | Sway dispersion | number | % leg | analyzer | RMS about the mean, 2 decimals | — | sensitive-health | IDB |
| `swayRange` | Sway range | number | % leg | analyzer | max − min | — | sensitive-health | IDB |
| `swayPath` | Sway path length | number | % leg | analyzer | sum of abs. differences between samples | — | sensitive-health | IDB |
| `lossEvents` | Large displacements `{t, value}` | array | ms, % leg | analyzer | abs(value) > `swayLossThreshold`; at most one per 1000 ms | may be empty | sensitive-health | IDB |
| `longestStableMs` | Longest stable interval | number | ms | analyzer | no sample above threshold and no gap > 500 ms | — | sensitive-health | IDB |

## SessionSeries (frame metrics)

One entry per analysed frame; arrays are index-aligned. Sensitivity `sensitive-health`, retention IDB.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `t` | Frame time | number[] | ms | capture | rounded media / capture time | — | none | IDB |
| `raw` | Primary signal from unfiltered landmarks, relative to baseline | (number \| null)[] | u | analyzer | direction × (raw − baseline), 2 decimals | null before calibration or when not measurable | sensitive-health | IDB |
| `filtered` | Same from filtered landmarks; this drives repetitions and hold | (number \| null)[] | u | analyzer | direction × (filtered − baseline), 2 decimals | null before calibration or when the frame is invalid | sensitive-health | IDB |
| `confidence` | Frame confidence | number[] | 0..1 | quality | mean visibility of required landmarks, 2 decimals | 0 when no person | none | IDB |
| `secondary` | Secondary signals, change from baseline (not direction-adjusted) | per-signal (number \| null)[] | signal's unit | analyzer | filtered − baseline, 2 decimals | null as above | sensitive-health | IDB |

## PoseTrack / PoseLandmark

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `PoseLandmark.x`, `.y` | Normalised image position | number | 0..1 of width / height | pose provider or synthetic generator | converted to px before geometry | — | sensitive-health | Transient |
| `PoseLandmark.z` | Model depth estimate | number | model units | pose provider | not used by any signal | not a 3D measurement | sensitive-health | Transient |
| `PoseLandmark.visibility` | Model-reported visibility | number | 0..1 | pose provider | used for quality gating | missing → 0 | none | Transient |
| `PoseTrack.t` | Frame times | number[] | ms | analyzer | rounded | — | none | IDB |
| `PoseTrack.frames` | Per frame 33 × (x, y, visibility) of the **unfiltered** landmarks, flattened | (number[] \| null)[] | normalised | analyzer | x, y rounded to 4 decimals; visibility to 2; `z` not stored | null when no person | sensitive-health | IDB |
| `PoseTrack.width`, `.height` | Source frame size | number | px | capture | last frame's size | — | none | IDB |

A pose track is a body-shape trace over time; treat it as sensitive even without video. The JSON export omits it unless requested and always omits it when "remove personal" is selected.

## Calibration

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `t` | Time calibration completed | number | ms | analyzer | — | — | none | IDB |
| `baseline` | Reference value of every wanted signal | `Partial<Record<SignalId, number>>` | signal's unit | analyzer | median over the still window (filtered signals) | a signal is absent if it was never measurable | sensitive-health | IDB |
| `method` | Calibration method | `'auto_static_median'` | — | analyzer | constant | — | none | IDB |
| `windowMs` | Required still-window length | number | ms | analyzer | 1500 by default | — | none | IDB |
| `frames` | Frames in the window | number | count | analyzer | — | ≥ 5 | none | IDB |

## MovementObservation

Sensitivity `sensitive-health`, retention IDB.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `id` | Rule id (e.g. `incomplete`, `tempo_fast`, `comp_<rule>`, `pain_high`) | string | — | feedback rules | — | — | sensitive-health | IDB |
| `kind` | `info`, `goal_met`, `review`, `unavailable`, `safety` | enum | — | feedback rules | — | — | sensitive-health | IDB |
| `metric` | Metric the rule used | string | — | feedback rules | — | — | none | IDB |
| `rule` | Human-readable rule | string | — | feedback rules | — | — | none | IDB |
| `threshold` | Threshold applied | number \| null | metric's unit | rule constant or user goal | — | null for descriptive rules | sensitive-health | IDB |
| `value` | Observed value | number \| null | metric's unit | metrics | — | null when unavailable | sensitive-health | IDB |
| `evidence` | Supporting repetitions or `[t0, t1]` window | object | index / ms | feedback rules | — | may be empty | sensitive-health | IDB |
| `confidence` | Confidence of the observation | number | 0..1 | feedback rules | mean confidence × coverage, 2 decimals; 1 for self-reported pain rules | — | none | IDB |
| `text` | Bilingual message | `L10n` | — | feedback rules | template | — | sensitive-health | IDB |

## PainLog

Self-reported, optional. Sensitivity `sensitive-health`, retention IDB.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `before`, `during`, `after` | Pain before / during / after the exercise | number \| null | 0–10 scale | user | — | integer 0..10; null if not answered | sensitive-health | IDB |
| `stability` | Perceived ankle stability (0 very unstable – 10 very stable) | number \| null | 0–10 scale | user | — | as above | sensitive-health | IDB |
| `fatigue` | Fatigue (0 none – 10 maximal) | number \| null | 0–10 scale | user | — | as above | sensitive-health | IDB |
| `notes` | Personal notes | string | — | user | free text | removed by "remove personal" export | sensitive-health | IDB |

## ModelVersion

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `provider` | Provider id | string | — | provider | `mediapipe-tasks-vision` | — | none | IDB |
| `model` | Model name | string | — | provider | `pose_landmarker_lite (float16)` or `pose_landmarker_full (float16)` | — | none | IDB |
| `runtime` | Runtime | string | — | provider | `wasm` | — | none | IDB |
| `delegate` | Delegate actually used | string | — | provider | `GPU`, or `CPU` if GPU creation failed | — | none | IDB |

## QualityAssessment

Capture quality, reported separately from execution quality. Sensitivity `none`, retention IDB.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `framesTotal` | Frames analysed | number | count | analyzer | — | — | none | IDB |
| `framesValid` | Measurable frames | number | count | analyzer | passed quality, jump gate and signal checks | — | none | IDB |
| `coverage` | Share of measurable frames | number | 0..1 | analyzer | valid / total | 0 with no frames | none | IDB |
| `meanConfidence`, `minConfidence` | Confidence over valid frames | number | 0..1 | analyzer | mean / min | 0 with no valid frames | none | IDB |
| `fps` | Effective analysis rate | number | frames/s | analyzer | (frames − 1) × 1000 / duration | 0 if duration is 0 | none | IDB |
| `discardedJumps` | Frames rejected by the jump gate | number | count | analyzer | — | — | none | IDB |
| `lowConfidenceEvents` | Times tracking was lost for > 1.5 s | number | count | analyzer | — | — | none | IDB |
| `repsEvaluable`, `repsDiscarded` | Repetition counts | number | count | analyzer | — | — | none | IDB |
| `grade` | `good`, `fair`, `poor` | enum | — | `gradeCapture` | poor: coverage < 0.7 or confidence < 0.5 or fps < 8; fair: coverage < 0.9 or confidence < 0.7 or fps < 15 | `poor` blocks score and comparison | none | IDB |
| `reasons` | Why the grade is not `good` | string[] | — | `gradeCapture` | `coverage`, `confidence`, `fps`, `discarded_reps` | may be empty | none | IDB |

## QualityScore

Experimental Movement Quality Score: compliance with configured goals, not a recovery measure. Sensitivity `sensitive-health`, retention IDB.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `evaluable` | Whether a total exists | boolean | — | scoring | false if grade is poor, < 3 reps, hold < 3000 ms, manual, or no weighted component available | — | sensitive-health | IDB |
| `total` | Score | number \| null | 0–100 | scoring | weighted mean of available components × 100, rounded | null if not evaluable | sensitive-health | IDB |
| `components` | `{id, weight, value, detail}` per component | array | value 0..1 | scoring | see `BIOMECHANICS.md` §13 | `value` null when its goal is not configured | sensitive-health | IDB |
| `reasonNotEvaluable` | `capture_quality`, `insufficient_reps`, `insufficient_data`, `manual` | string? | — | scoring | — | only when not evaluable | none | IDB |
| `experimental` | Marker | `true` | — | scoring | constant | — | none | IDB |

## IntakeProfile

Self-reported context of the injury (page *My case and report*). Stored in IndexedDB (`kv` → `intake`) until the user deletes local data. **The text of an uploaded or pasted report is processed in memory and never stored**; only a quoted sentence is copied into the `note` of a plan item the user chooses to add.

| Field | Description | Type | Unit | Origin | Calculation | Validation / nulls | Sensitivity | Retention |
|---|---|---|---|---|---|---|---|---|
| `schemaVersion` | Schema version | number | – | system | constant | required | none | local, until deleted |
| `updatedAt` | Last save | ISO string | – | system | set on save | required | none | local, until deleted |
| `injuryDate` | Date of the injury | `YYYY-MM-DD` \| null | – | user | – | not in the future; null if unknown | sensitive-health | local, until deleted |
| `side` | Injured ankle | `left` \| `right` | – | user | – | required | sensitive-health | local, until deleted |
| `evaluatedByProfessional` | A professional has assessed the injury | boolean | – | user | – | required | sensitive-health | local, until deleted |
| `inTherapy` | Currently attending physiotherapy | boolean | – | user | – | required | sensitive-health | local, until deleted |
| `therapySessions` | Therapy sessions completed | integer \| null | sessions | user | – | ≥ 0; null if not given; displayed only, never unlocks exercises | sensitive-health | local, until deleted |
| `weightBearing` | Self-reported weight-bearing tolerance | `none` \| `partial` \| `full` | – | user | – | required | sensitive-health | local, until deleted |
| `painNow` | Pain right now | integer \| null | 0–10 | user | – | null if not given | sensitive-health | local, until deleted |
| `redFlags` | Warning signs ticked | string[] | – | user | – | any entry suppresses all suggestions | sensitive-health | local, until deleted |

Derived, not stored: `Orientation` (`src/engine/intake/orientation.ts`, rules version `0.1.0`) and `ReportFindings` (`src/engine/intake/reportParser.ts`).

## Traceability

Every figure on the dashboard can be followed down to the landmarks it came from:

| Level | Entity | Link to the next level |
|---|---|---|
| 1. Dashboard / compare / report value | `TrendPoint` (`analytics.trend`) | computed from `Session.metrics`, `Session.score`, `Session.pain`, `Session.quality`; blank when the session is not comparable |
| 2. Session summary | `Session.metrics`, `Session.observations` | aggregates of `Session.reps`; each observation lists `evidence.reps` or a time window |
| 3. Repetition | `Repetition` | `startT`, `peakT`, `endT` index into `SessionSeries.t` |
| 4. Frame series | `SessionSeries.filtered` (used for decisions) and `.raw` (unfiltered) | both relative to `Session.calibration.baseline`; same index as `PoseTrack` frames |
| 5. Landmarks | `PoseTrack.frames` | raw model output for that frame, with `Session.model` and `Session.filter` recording how it was produced |

The repetitions CSV carries `session_id`, `metrics_version`, `model`, `synthetic` and `source` on every row for the same purpose. The source video exists only if the user chose to keep it.

## Versioning

| Constant | Value | Meaning | When to change |
|---|---|---|---|
| `SCHEMA_VERSION` | `1` | Shape of persisted records | When a persisted entity changes incompatibly. Import skips records whose `schemaVersion` differs |
| `METRICS_VERSION` | `'1.0.0'` | Metric methodology | When any metric definition, filter default or repetition rule changes |
| IndexedDB version | `1` | Object stores `sessions`, `videos`, `kv` | When stores or indexes change |
| JSON `exportVersion` | `1` | Export envelope | When the envelope changes |

Comparability rules (`analytics.comparable`). Two sessions are comparable only if **all** hold:

| Check | Reason code |
|---|---|
| Same `exerciseId` | `exercise` |
| Same `side` | `side` |
| Same `metricsVersion` | `metrics_version` |
| Same `synthetic` flag | `synthetic` |
| Neither is a manual log | `manual` |
| Neither capture is graded `poor` | `capture_quality` |

`trend()` uses the latest measured session as the reference and sets range, tempo, variability, score and hold values to `null` for sessions that are not comparable with it; repetitions, self-reported pain and coverage are still listed. `adherence()` ignores synthetic sessions. `bilateral()` pairs the latest left and right captures of an exercise that share `synthetic` and `metricsVersion` and are not manual or poor.
