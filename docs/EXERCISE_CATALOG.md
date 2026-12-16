# Exercise catalogue

Generated from `src/data/exercises.ts` (21 exercises). The catalogue describes what the engine can track; it is not a prescription. The app only logs real sessions for exercises the user has added to a plan and attested as indicated by a health professional.

> Experimental software, not a medical device. No exercise has been evaluated on real subjects; thresholds are engineering defaults, not clinical values.

## 1. Overview

Direction is the multiplier applied to the change from the calibrated baseline so that the intended movement is positive. Signal definitions are in `BIOMECHANICS.md`.

| # | id | Name (ES) | Name (EN) | Category | View | Mode | Primary signal (direction, unit) | Status |
|---|---|---|---|---|---|---|---|---|
| 1 | `dorsiflexion` | Dorsiflexión activa | Active dorsiflexion | mobility | sagittal | reps | `ankle_angle` (−1, °) | `engine_tested_synthetic` |
| 2 | `plantarflexion` | Flexión plantar activa | Active plantarflexion | mobility | sagittal | reps | `ankle_angle` (+1, °) | `engine_tested_synthetic` |
| 3 | `inversion` | Inversión activa | Active inversion | mobility | frontal | reps | `foot_frontal` (+1, °) | `experimental` |
| 4 | `eversion` | Eversión activa | Active eversion | mobility | frontal | reps | `foot_frontal` (−1, °) | `experimental` |
| 5 | `ankle_pumps` | Movilidad activa del tobillo (bombeo) | Active ankle mobility (pumps) | mobility | sagittal | reps | `ankle_angle` (+1, °) | `engine_tested_synthetic` |
| 6 | `ankle_circles` | Círculos de tobillo | Ankle circles | mobility | sagittal | manual | — | `manual_only` |
| 7 | `knee_to_wall` | Rodilla hacia la pared (cuando esté indicada) | Knee-to-wall lunge (when indicated) | mobility | sagittal | reps | `shank_incl` (+1, °) | `engine_tested_synthetic` |
| 8 | `resisted_dorsiflexion` | Dorsiflexión resistida con banda | Band-resisted dorsiflexion | strength | sagittal | reps | `ankle_angle` (−1, °) | `engine_tested_synthetic` |
| 9 | `resisted_plantarflexion` | Flexión plantar resistida con banda | Band-resisted plantarflexion | strength | sagittal | reps | `ankle_angle` (+1, °) | `engine_tested_synthetic` |
| 10 | `resisted_inversion` | Inversión resistida con banda | Band-resisted inversion | strength | frontal | reps | `foot_frontal` (+1, °) | `experimental` |
| 11 | `resisted_eversion` | Eversión resistida con banda | Band-resisted eversion | strength | frontal | reps | `foot_frontal` (−1, °) | `experimental` |
| 12 | `heel_raise_bilateral` | Elevación bilateral de talones | Bilateral heel raise | functional | sagittal | reps | `heel_rise` (+1, % shank) | `engine_tested_synthetic` |
| 13 | `heel_raise_single` | Elevación unilateral de talón | Single-leg heel raise | functional | sagittal | reps | `heel_rise` (+1, % shank) | `engine_tested_synthetic` |
| 14 | `toe_raise` | Elevación de puntas | Toe raise | functional | sagittal | reps | `toe_rise` (+1, % shank) | `engine_tested_synthetic` |
| 15 | `step_up` | Subida a un step | Step-up | functional | sagittal | reps | `hip_height` (+1, % trunk) | `engine_tested_synthetic` |
| 16 | `step_down` | Descenso controlado de un step | Controlled step-down | functional | sagittal | reps | `knee_flexion` (+1, °) | `engine_tested_synthetic` |
| 17 | `lateral_step_up` | Subida lateral a un step | Lateral step-up | functional | frontal | reps | `hip_height` (+1, % trunk) | `engine_tested_synthetic` |
| 18 | `balance_double` | Equilibrio bipodal | Double-leg balance | balance | frontal | hold | `sway_x` (+1, % leg) | `engine_tested_synthetic` |
| 19 | `balance_single` | Equilibrio unipodal | Single-leg balance | balance | frontal | hold | `sway_x` (+1, % leg) | `engine_tested_synthetic` |
| 20 | `weight_shift` | Transferencia de peso | Weight shift | balance | frontal | reps | `sway_x` (−1, % leg) | `experimental` |
| 21 | `reach` | Alcance controlado en apoyo unipodal | Controlled single-leg reach | balance | frontal | hold | `sway_x` (+1, % leg) | `experimental` |

Counts by status: 14 `engine_tested_synthetic`, 6 `experimental`, 1 `manual_only`.

Categories as shown in the app: mobility = "Movilidad / Mobility"; strength = "Fortalecimiento con banda / Band strengthening"; functional = "Funcionales / Functional"; balance = "Equilibrio y propiocepción / Balance & proprioception".

## 2. Default thresholds and compensation rules

Thresholds are in the unit of the primary signal. Start, minimum amplitude, hysteresis and minimum repetition time apply to `reps` exercises; the sway-loss threshold applies to `hold` exercises. All goal fields (`targetRom`, `targetReps`, `targetSets`, `targetTempoMs`, `targetHoldMs`) default to `null`: without goals the app only describes what it observed. Compensation thresholds are the maximum tolerated absolute change from baseline of a secondary signal during a repetition (degrees, or % of leg length for `knee_frontal`, % of shank length for `heel_rise`).

| id | Start | Min. amplitude | Hysteresis | Min. rep (ms) | Sway loss (% leg) | Required landmarks | Secondary signals | Compensation rules (signal > threshold) |
|---|---|---|---|---|---|---|---|---|
| `dorsiflexion` | 4 | 8 | 2.5 | 500 | — | hip, knee, ankle, heel, toe | `knee_flexion` | `knee_motion`: `knee_flexion` > 10 (the knee moved during the exercise) |
| `plantarflexion` | 4 | 8 | 2.5 | 500 | — | hip, knee, ankle, heel, toe | `knee_flexion` | `knee_motion`: `knee_flexion` > 10 (the knee moved during the exercise) |
| `inversion` | 5 | 9 | 3 | 500 | — | knee, ankle, heel, toe | `knee_frontal` | `knee_frontal`: `knee_frontal` > 6 (lateral knee deviation) |
| `eversion` | 5 | 9 | 3 | 500 | — | knee, ankle, heel, toe | `knee_frontal` | `knee_frontal`: `knee_frontal` > 6 (lateral knee deviation) |
| `ankle_pumps` | 4 | 8 | 2.5 | 500 | — | hip, knee, ankle, heel, toe | `knee_flexion` | `knee_motion`: `knee_flexion` > 10 (the knee moved during the exercise) |
| `ankle_circles` | — | — | — | — | — | knee, ankle, heel, toe | — | — |
| `knee_to_wall` | 4 | 10 | 2.5 | 500 | — | knee, ankle, heel, toe | `heel_rise` | `heel_lift`: `heel_rise` > 6 (the heel lifted off the floor) |
| `resisted_dorsiflexion` | 4 | 8 | 2.5 | 500 | — | hip, knee, ankle, heel, toe | `knee_flexion` | `knee_motion`: `knee_flexion` > 10 (the knee moved during the exercise) |
| `resisted_plantarflexion` | 4 | 8 | 2.5 | 500 | — | hip, knee, ankle, heel, toe | `knee_flexion` | `knee_motion`: `knee_flexion` > 10 (the knee moved during the exercise) |
| `resisted_inversion` | 5 | 9 | 3 | 500 | — | knee, ankle, heel, toe | `knee_frontal` | `knee_frontal`: `knee_frontal` > 6 (lateral knee deviation) |
| `resisted_eversion` | 5 | 9 | 3 | 500 | — | knee, ankle, heel, toe | `knee_frontal` | `knee_frontal`: `knee_frontal` > 6 (lateral knee deviation) |
| `heel_raise_bilateral` | 5 | 12 | 3 | 500 | — | shoulder, hip, knee, ankle, heel, toe | `knee_flexion`, `trunk_lean` | `knee_bend`: `knee_flexion` > 12 (knee bending during the raise); `trunk_lean`: `trunk_lean` > 10 (trunk lean) |
| `heel_raise_single` | 5 | 12 | 3 | 500 | — | shoulder, hip, knee, ankle, heel, toe | `knee_flexion`, `trunk_lean` | `knee_bend`: `knee_flexion` > 12 (knee bending during the raise); `trunk_lean`: `trunk_lean` > 10 (trunk lean) |
| `toe_raise` | 4 | 8 | 2.5 | 500 | — | shoulder, hip, knee, ankle, heel, toe | `trunk_lean` | `trunk_lean`: `trunk_lean` > 10 (trunk lean) |
| `step_up` | 3 | 8 | 2 | 700 | — | shoulder, hip, knee, ankle, heel, toe | `knee_flexion`, `hip_flexion`, `trunk_lean` | `trunk_lean`: `trunk_lean` > 15 (trunk lean) |
| `step_down` | 8 | 20 | 4 | 700 | — | shoulder, hip, knee, ankle, heel, toe | `hip_flexion`, `trunk_lean`, `ankle_angle` | `trunk_lean`: `trunk_lean` > 15 (trunk lean) |
| `lateral_step_up` | 3 | 8 | 2 | 700 | — | shoulder, hip, knee, ankle (both sides) | `knee_frontal`, `trunk_lean` | `knee_frontal`: `knee_frontal` > 6 (lateral knee deviation); `trunk_lean`: `trunk_lean` > 12 (trunk lean) |
| `balance_double` | — | — | — | — | 8 | shoulder, hip, knee, ankle (both sides) | `trunk_lean` | — |
| `balance_single` | — | — | — | — | 8 | shoulder, hip, knee, ankle (both sides) | `trunk_lean` | — |
| `weight_shift` | 3 | 6 | 1.5 | 600 | — | shoulder, hip, knee, ankle (both sides) | `trunk_lean` | `trunk_lean`: `trunk_lean` > 12 (trunk lean) |
| `reach` | — | — | — | — | 12 | shoulder, hip, knee, ankle (both sides) | `trunk_lean` | — |

## 3. Implementation status

| Status | Meaning | UI label |
|---|---|---|
| `engine_tested_synthetic` | The measurement engine for this exercise is covered by automated tests on synthetic sequences with known ground truth (for `reps` exercises: exact repetition count and mean absolute amplitude error below 2 units with the generator's default landmark noise, both sides; for balance: a hold test on `balance_single`). This is software verification only. There is no real-subject or clinical evaluation. | "Automatic measurement (beta)" |
| `experimental` | Measurement exists but is not considered reliable. For these exercises the tests only check repetition counting on a noise-free synthetic sequence; for the frontal foot signal a test asserts that it is **not** reliable under realistic landmark noise. The session screen shows a warning with the limitation text. | "Experimental" |
| `manual_only` | No automatic measurement. Camera and video sources are disabled; the user logs repetitions and sets by hand. Manual logs count toward adherence and produce no movement metrics. | "Manual log" |

Notes:

- The four inversion/eversion exercises are `experimental` because rearfoot motion cannot be measured reliably with 33 body landmarks; manual logging is recommended.
- `weight_shift` and `reach` are `experimental`. `reach` measures only time and trunk sway; reach distance is not measured.
- `ankle_circles` is `manual_only` because the motion is out of the image plane.
- `ankle_pumps` counts and measures each cycle on its plantarflexion phase only.
- `hold` exercises share the same synthetic script (`balance`).

## 4. Limitations per exercise

Text shown in the app (English version), verbatim from the catalogue.

| id | Limitations (EN, from the catalogue) |
|---|---|
| `dorsiflexion` | 2D image-plane estimate: sensitive to camera orientation, clothing/footwear and model accuracy at heel and forefoot. Reports change from the calibrated posture, not a clinical joint range. |
| `plantarflexion` | 2D image-plane estimate: sensitive to camera orientation, clothing/footwear and model accuracy at heel and forefoot. Reports change from the calibrated posture, not a clinical joint range. |
| `inversion` | Rearfoot motion (inversion/eversion) cannot be measured reliably with conventional body landmarks. Experimental signal; manual logging is recommended. |
| `eversion` | Rearfoot motion (inversion/eversion) cannot be measured reliably with conventional body landmarks. Experimental signal; manual logging is recommended. |
| `ankle_pumps` | Each cycle is counted and measured only on its plantarflexion phase. 2D image-plane estimate: sensitive to camera orientation, clothing/footwear and model accuracy at heel and forefoot. Reports change from the calibrated posture, not a clinical joint range. |
| `ankle_circles` | Out-of-plane motion: not reliably measurable with one camera. Manual logging only. |
| `knee_to_wall` | Estimates tibial inclination relative to image vertical; needs a level camera. The clinical test uses distance or an inclinometer (Bennell 1998; Konor 2012). |
| `resisted_dorsiflexion` | 2D image-plane estimate: sensitive to camera orientation, clothing/footwear and model accuracy at heel and forefoot. Reports change from the calibrated posture, not a clinical joint range. |
| `resisted_plantarflexion` | 2D image-plane estimate: sensitive to camera orientation, clothing/footwear and model accuracy at heel and forefoot. Reports change from the calibrated posture, not a clinical joint range. |
| `resisted_inversion` | Rearfoot motion (inversion/eversion) cannot be measured reliably with conventional body landmarks. Experimental signal; manual logging is recommended. |
| `resisted_eversion` | Rearfoot motion (inversion/eversion) cannot be measured reliably with conventional body landmarks. Experimental signal; manual logging is recommended. |
| `heel_raise_bilateral` | Heel height relative to the forefoot, normalised by shank length in the image. Does not measure force or load. |
| `heel_raise_single` | Same as bilateral raise. Does not measure the load borne by the leg. |
| `toe_raise` | Forefoot height relative to the heel; the forefoot keypoint is the least stable of the model. |
| `step_up` | Vertical hip displacement in the image (needs a fixed camera). Does not infer forces, weight distribution or ligament load. |
| `step_down` | 2D estimated knee flexion. Does not infer reaction forces or load. |
| `lateral_step_up` | Frontal knee deviation is a 2D projection, not a clinical valgus angle. |
| `balance_double` | Visual trunk sway in the frontal plane. NOT the centre of pressure from a force plate. |
| `balance_single` | Visual trunk sway relative to the stance ankle. NOT a centre-of-pressure measurement. |
| `weight_shift` | Measures visual trunk displacement; not the actual weight distribution between legs. |
| `reach` | Only time and trunk sway are estimated. Reach distance (e.g. SEBT) is NOT measured: log it manually with your professional. |

Every exercise also carries the same safety warning: "Do it only if your health professional indicated it for your stage. Stop if pain increases, or with instability or new symptoms."

## 5. References per exercise

Keys resolve to `src/data/references.ts`; see `EVIDENCE_MATRIX.md`. A reference attached to an exercise gives context for the exercise; it is not evidence that this app measures it accurately.

| id | References |
|---|---|
| `dorsiflexion` | martin2021, vuurberg2018 |
| `plantarflexion` | martin2021, vuurberg2018 |
| `inversion` | martin2021 |
| `eversion` | martin2021 |
| `ankle_pumps` | bleakley2010, martin2021 |
| `ankle_circles` | martin2021 |
| `knee_to_wall` | bennell1998, konor2012, martin2021 |
| `resisted_dorsiflexion` | martin2021, doherty2017 |
| `resisted_plantarflexion` | martin2021, doherty2017 |
| `resisted_inversion` | martin2021, hertel2019 |
| `resisted_eversion` | martin2021, hertel2019 |
| `heel_raise_bilateral` | martin2021, smith2021 |
| `heel_raise_single` | martin2021, smith2021 |
| `toe_raise` | martin2021 |
| `step_up` | martin2021, stenum2021 |
| `step_down` | martin2021, stenum2021 |
| `lateral_step_up` | martin2021 |
| `balance_double` | martin2021, guo2024, doherty2017 |
| `balance_single` | martin2021, guo2024, hertel2019 |
| `weight_shift` | martin2021 |
| `reach` | gribble2012, martin2021 |
