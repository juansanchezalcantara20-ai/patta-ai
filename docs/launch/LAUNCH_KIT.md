# Launch kit

Ready-to-use texts. Every claim below matches the [test report](../TEST_REPORT.md); please keep the caveats when editing.
Live app (verified 2026-12-16): https://juansanchezalcantara20-ai.github.io/patta-ai/ · Repository: https://github.com/juansanchezalcantara20-ai/patta-ai

## 1. GitHub repository description (≤ 350 chars)
> Open-source, on-device movement tracking for ankle-sprain rehab exercises: computer vision (MediaPipe), biomechanics, rep counting, explainable feedback and analytics. Experimental — not a medical device.

Topics: `computer-vision` `pose-estimation` `mediapipe` `rehabilitation` `physiotherapy` `digital-health` `biomechanics` `data-analytics` `data-governance` `react` `typescript` `privacy-by-design` `open-source`

## 2. LinkedIn post (Spanish)
> **Convertí mi esguince de tobillo en un proyecto de inteligencia artificial.**
>
> Hace unos meses me lesioné el tobillo. Entre consultas, descanso y fisioterapia descubrí algo que cualquier paciente conoce: en casa, los ejercicios se vuelven repetitivos y uno nunca sabe con certeza si los está haciendo como le indicaron, ni si esta semana va mejor que la anterior.
>
> Como estoy culminando mi maestría en Data Analytics e Inteligencia Artificial, me hice una pregunta: ¿puede la visión computacional ayudar a comprender y documentar ese proceso?
>
> Así nació **ReMotion AI**, un proyecto open source y experimental:
>
> 🎥 **Computer Vision**: detección de pose en el navegador (MediaPipe), con cámara en vivo o video grabado.
> 📐 **Biomecánica**: ángulos estimados respecto a una postura calibrada, conteo de repeticiones con máquinas de estados, tempo y posibles compensaciones.
> 📊 **Data Analytics**: dashboard de evolución que solo compara sesiones realmente comparables.
> 🗂️ **Data Governance**: métricas versionadas, diccionario de datos y trazabilidad de cada indicador.
> 🔒 **Privacidad**: todo se procesa en el dispositivo. Sin servidor, sin cuenta, sin rastreadores.
> 🧪 **Ingeniería de software**: 85 pruebas unitarias, pruebas end-to-end y de accesibilidad, CI/CD.
>
> Lo que **no** es: no es un dispositivo médico, no diagnostica y no reemplaza al fisioterapeuta. Tampoco está validado clínicamente: hoy el motor está verificado con secuencias sintéticas y el siguiente paso es contrastarlo con personas reales e instrumentos de referencia. Lo documenté tal cual, incluidas las limitaciones (por ejemplo, inversión y eversión siguen marcadas como experimentales porque la cámara no las mide con fiabilidad).
>
> Si eres fisioterapeuta, especialista en biomecánica o ingeniero y quieres revisar las reglas o colaborar con la validación, me encantaría conversar.
>
> Pruébalo: https://juansanchezalcantara20-ai.github.io/patta-ai/
>
> Código y documentación: https://github.com/juansanchezalcantara20-ai/patta-ai
>
> La idea de analizar la técnica cuadro por cuadro se inspiró en el concepto «Form Check con IA» de Miss Yera (@soymissyera).
>
> #ComputerVision #ArtificialIntelligence #DataAnalytics #DataGovernance #DigitalHealth #SoftwareEngineering #OpenSource

## 3. LinkedIn post (English, short)
> I turned my ankle sprain into an AI project.
>
> Doing rehab exercises at home, I never knew whether I was moving as instructed or improving week to week. So I built **ReMotion AI**: an open-source, experimental web app that uses on-device pose estimation to count repetitions, estimate movement relative to a calibrated start, flag possible compensations and chart progress — with no server, no account and no video upload.
>
> It is not a medical device and it is not clinically validated. The engine is verified on synthetic sequences; real-world validation with reference instruments is the next step, and the limitations are documented openly.
>
> Feedback from physiotherapists and engineers is very welcome: https://github.com/juansanchezalcantara20-ai/patta-ai
>
> #ComputerVision #AI #DataAnalytics #DataGovernance #DigitalHealth #SoftwareEngineering #OpenSource

## 4. Technical summary for AI / ML professionals
- **Pipeline**: MediaPipe Pose Landmarker (BlazePose GHUM, 33 landmarks, WASM + GPU delegate, self-hosted) → per-frame quality gate (visibility, framing, limb size, jump rejection) → One Euro filter on landmarks (raw preserved) → aspect-correct 2D signals → automatic baseline calibration → hysteresis state machine for repetitions or hold analysis → rule-based observations and a decomposable score.
- **Design choices**: relative change from a calibrated posture instead of absolute joint angles; monocular z is discarded; no generative model; pose provider is an interface (a seeded synthetic kinematic generator implements it for the demo and tests).
- **Engineering**: TypeScript engine independent of React; versioned schema and metrics with comparability rules; IndexedDB persistence; strict CSP and a test that fails on any cross-origin request; 85 unit tests, 10 end-to-end tests including axe accessibility checks; CI with GitHub Actions.
- **Honest evaluation status**: verified on synthetic sequences (exact rep count, amplitude MAE < 2 units under landmark noise) and smoke-tested with the real model on a static-person video. No accuracy study on real movement yet; no device benchmarks yet. Inversion/eversion are explicitly experimental, with a test that documents their unreliability.

## 5. Summary for physiotherapists
ReMotion AI is a companion for exercises **you** have already prescribed. The patient films the exercise from the indicated view; the app estimates how much the segment moved relative to the starting posture, counts repetitions, measures tempo and notes visible compensations (for example knee movement during an ankle exercise). You can set the targets (minimum excursion, tempo, repetitions); without targets the app only describes. Patients can share a report with per-repetition data and their self-reported pain.

Important: values are 2D camera estimates, not goniometry; nothing is inferred about load, force, plantar pressure or muscle activation; inversion/eversion are not measured reliably; the app never suggests progression. It has not been clinically validated, and its exercise texts and rules still need professional review — your critique is exactly what the project is looking for.

## 6. Summary for end users (Spanish)
ReMotion AI te acompaña mientras haces los ejercicios que tu fisioterapeuta ya te indicó. Colocas el celular, la aplicación reconoce tu pierna y tu pie, cuenta las repeticiones y te muestra cómo fue cada una. Con el tiempo puedes ver tu historial y compartir un reporte con tu fisioterapeuta. Tus videos no salen de tu celular. No es un médico ni un diagnóstico: si el dolor aumenta o algo no va bien, detente y consulta a tu profesional de salud.

## 7. How to explain the validation results
- "The engine counts repetitions exactly and estimates amplitude within 2 units **on computer-generated sequences with added noise**." ✔️ accurate.
- "The real pose model runs in the browser on live camera and uploaded video." ✔️ accurate (checked with a static-person clip).
- "It measures ankle range of motion accurately." ✖️ not supported — no comparison with a reference on real people has been done.
- "Clinically validated / helps you recover faster." ✖️ not supported.

## 8. Demo script (≈ 60 s screen recording)
1. Landing → *Try the demo* (banner "synthetic data" visible).
2. Live demo: skeleton, repetition counter, "Measuring" status.
3. Results: per-repetition chart, observations with evidence, score breakdown, capture quality shown separately.
4. Dashboard: trends and "comparable sessions only" note; comparator.
5. Export: CSV and annotated vertical video.
6. Settings → privacy: on-device processing, delete all data.
7. Close on the Science & limitations page.

A recorded demo video is not included in the repository; record it from the deployed site following this script.
