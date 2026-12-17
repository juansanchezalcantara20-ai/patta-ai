<p align="center">
  <img src="public/favicon.svg" width="84" alt="ReMotion AI logo" />
</p>
<h1 align="center">ReMotion AI</h1>
<p align="center"><a href="https://github.com/juansanchezalcantara20-ai/patta-ai/actions/workflows/deploy.yml"><img src="https://github.com/juansanchezalcantara20-ai/patta-ai/actions/workflows/deploy.yml/badge.svg" alt="CI and deploy status" /></a> <img src="https://img.shields.io/badge/license-Apache--2.0-blue" alt="License: Apache-2.0" /></p>
<p align="center"><strong>Turning recovery into measurable progress.</strong><br/>
Open-source, on-device movement tracking for ankle-sprain rehabilitation exercises, using computer vision, biomechanics and movement analytics.</p>

<p align="center">
  <a href="README.es.md">Español</a> ·
  <a href="docs/USER_GUIDE.md">User guide</a> ·
  <a href="docs/ARCHITECTURE.md">Architecture</a> ·
  <a href="docs/TEST_REPORT.md">Test report</a> ·
  <a href="DISCLAIMER.md">Disclaimer</a>
</p>

<p align="center"><strong>▶ <a href="https://juansanchezalcantara20-ai.github.io/patta-ai/">Open the live app</a></strong> — try the synthetic demo in your browser, nothing is uploaded.</p>

> **Experimental project — not a medical device.** ReMotion AI does not diagnose, does not prescribe and does not replace a physiotherapist or physician. It has **not** been clinically validated. See [DISCLAIMER.md](DISCLAIMER.md).

![Results screen with per-repetition analysis (synthetic demo data)](docs/screenshots/04-results.png)

## Why this exists

This project was born during its author's own recovery from an ankle sprain, while finishing a master's degree in Data Analytics and Artificial Intelligence. Home exercises are repetitive; it is hard to know whether a movement was done as indicated, to notice compensations, or to see small improvements without measurements. ReMotion AI asks a simple question:

*Can computer vision and data analytics help people understand, monitor and document their rehabilitation exercises — honestly, privately, and alongside their physiotherapist?*

The author's recovery is the inspiration, not evidence: nothing here is presented as clinical validation.

## What it does

| | |
|---|---|
| **Live camera session** | Real pose detection in the browser, skeleton overlay, automatic calibration, repetition counting, tempo, possible compensations, capture-quality indicators, optional sound cues. Stops measuring when confidence is too low instead of guessing. |
| **Recorded video analysis** | Upload a video; frames are analysed at their real timestamps. Interactive replay synchronised with the signal chart and repetition markers. |
| **Demo mode** | A computer-generated figure with scripted movement, always labelled as synthetic, so anyone can try the full flow without filming themselves. |
| **Exercise library** | 21 ankle exercises (mobility, resistance band, functional, balance) with purpose, setup, camera view, measurable signals, limitations, references and an educational anatomy diagram. |
| **My case and report** | Answer a short intake and optionally let the app read your report *on your device* (text PDF or pasted text). It lists the exercises the report mentions and drafts a plan you confirm with your professional. Experimental; it matches words, it does not interpret your injury. |
| **Movement animation and countdown** | A looping schematic of each exercise, and a configurable countdown before a camera capture starts measuring. |
| **Explainable feedback** | Rule-based observations, each with its metric, rule, threshold, time evidence and confidence. Never tells you to push harder. |
| **Analytics dashboard** | History, trends between *comparable* sessions only, adherence, self-reported pain, data quality, bilateral view and a two-session comparator. |
| **Exports** | Per-repetition CSV, structured JSON, printable session/history/physiotherapist reports, and an annotated video (including 1080×1920 vertical) with optional face pixelation. |
| **Privacy by design** | No backend, no account, no trackers. Video never leaves the device and is stored only if you opt in. |

<p>
  <img src="docs/screenshots/03-live-demo.png" width="49%" alt="Live session screen in demo mode" />
  <img src="docs/screenshots/05-dashboard.png" width="49%" alt="Progress dashboard" />
</p>
<p>
  <img src="docs/screenshots/02-exercise-anatomy.png" width="49%" alt="Exercise detail with anatomy diagram" />
  <img src="docs/screenshots/06-compare.png" width="49%" alt="Session comparator" />
</p>
<p align="center">
  <img src="docs/screenshots/08-mobile-landing-dark.png" width="24%" alt="Mobile landing, dark mode" />
  <img src="docs/screenshots/09-mobile-live-dark.png" width="24%" alt="Mobile live session, dark mode" />
  <img src="docs/screenshots/10-mobile-results-dark.png" width="24%" alt="Mobile results, dark mode" />
</p>

*All screenshots show the synthetic demo. No real person or personal data appears.*

## Implementation status — stated plainly

| Status | Exercises | Meaning |
|---|---|---|
| `engine_tested_synthetic` (14) | Dorsiflexion, plantarflexion, ankle pumps, knee-to-wall, resisted dorsiflexion / plantarflexion, bilateral and single-leg heel raise, toe raise, step-up, step-down, lateral step-up, double- and single-leg balance | The measurement engine passes automated tests on synthetic sequences. **Not yet tested against real people with a reference instrument.** |
| `experimental` (6) | Inversion, eversion, resisted inversion / eversion, weight shift, controlled reach | A signal is computed but is not reliable enough; our own tests demonstrate this for inversion/eversion. Manual logging is offered. |
| `manual_only` (1) | Ankle circles | Not measured; manual log only. |

What has and has not been verified is detailed in the [test report](docs/TEST_REPORT.md) and the [validation protocol](docs/VALIDATION_PROTOCOL.md).

## How it works

```mermaid
flowchart LR
  A[Camera / video / synthetic] --> B[Pose provider<br/>MediaPipe Pose Landmarker<br/>WASM, on-device]
  B --> C[Quality gate<br/>visibility, framing, jumps]
  C --> D[One Euro filter<br/>raw kept]
  D --> E[Biomechanics<br/>aspect-correct 2D signals]
  E --> F[Calibration<br/>relative change]
  F --> G[Rep state machine<br/>or hold analysis]
  G --> H[Metrics · rules · score]
  H --> I[(IndexedDB<br/>local only)]
  I --> J[Dashboard · reports · exports]
```

- **Pose**: MediaPipe Pose Landmarker (33 landmarks including heel and toe), self-hosted model and WASM, behind a `PoseProvider` interface so other models can be added.
- **Biomechanics**: a UI-independent engine. Angles are computed in pixel space with `atan2`, and reported as **change from a calibrated starting posture** rather than as absolute clinical joint angles. See [BIOMECHANICS.md](docs/BIOMECHANICS.md).
- **Repetitions**: configurable state machine with hysteresis, minimum amplitude and duration, incomplete-rep reasons and tracking-loss handling.
- **Data governance**: versioned schema and metric definitions, comparability rules, a [data dictionary](docs/DATA_DICTIONARY.md) and traceability from every dashboard number to per-frame signals.
- **Stack**: React 19, TypeScript, Vite, Tailwind CSS, Recharts, IndexedDB, Vitest, Playwright, GitHub Actions.

## Quick start

```bash
git clone https://github.com/juansanchezalcantara20-ai/patta-ai.git
cd patta-ai
npm ci
npm run dev        # http://localhost:5173
```

```bash
npm run lint && npm run typecheck && npm test   # static checks + unit tests
npm run build && npm run test:e2e               # production build + end-to-end tests
```

The camera requires `https://` or `localhost`. More in [INSTALL.md](docs/INSTALL.md).

## Documentation

| Topic | Document |
|---|---|
| Architecture and decision records | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Angles, sign conventions, calibration, filters | [docs/BIOMECHANICS.md](docs/BIOMECHANICS.md) |
| Exercise catalogue | [docs/EXERCISE_CATALOG.md](docs/EXERCISE_CATALOG.md) |
| Data dictionary and versioning | [docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md) |
| Scientific evidence matrix | [docs/EVIDENCE_MATRIX.md](docs/EVIDENCE_MATRIX.md) |
| Model card | [docs/MODEL_CARD.md](docs/MODEL_CARD.md) |
| Validation protocol | [docs/VALIDATION_PROTOCOL.md](docs/VALIDATION_PROTOCOL.md) |
| Test report (real results) | [docs/TEST_REPORT.md](docs/TEST_REPORT.md) |
| Install / user guide | [docs/INSTALL.md](docs/INSTALL.md) · [docs/USER_GUIDE.md](docs/USER_GUIDE.md) |
| Privacy · Security · Disclaimer | [PRIVACY.md](PRIVACY.md) · [SECURITY.md](SECURITY.md) · [DISCLAIMER.md](DISCLAIMER.md) |
| Roadmap · Changelog · Contributing | [ROADMAP.md](ROADMAP.md) · [CHANGELOG.md](CHANGELOG.md) · [CONTRIBUTING.md](CONTRIBUTING.md) |
| Launch material | [docs/launch/LAUNCH_KIT.md](docs/launch/LAUNCH_KIT.md) |

## Known limitations

- A phone camera gives **2D projections**. Out-of-plane movement and camera placement change the numbers; they are estimates relative to your own calibrated start, not goniometer readings.
- Foot landmarks from general body-pose models are the least stable ones; shoes, bands and poor lighting make them worse.
- No force, load, plantar pressure, centre of pressure or muscle activation is measured. The anatomy view is educational.
- The Movement Quality Score is an **experimental** summary of compliance with configured technical goals, with configurable weights. It is not a percentage of healing.
- Only desktop Chromium is covered by automated tests so far.

## Acknowledgements

- The idea of frame-by-frame form checking with pose detection was inspired by the *"Form Check con IA"* concept shared by **Miss Yera (@soymissyera)**. ReMotion AI is an independent implementation; no code or content was reused.
- Pose estimation by [MediaPipe](https://developers.google.com/mediapipe) (Google, Apache-2.0). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Clinical background starts from Martin RL et al., *Ankle Stability and Movement Coordination Impairments: Lateral Ankle Ligament Sprains Revision 2021*, JOSPT. doi:10.2519/jospt.2021.0302.

## Author and licence

Created by **Juan Luis Sánchez Alcántara**. Licensed under [Apache-2.0](LICENSE).

Physiotherapists, biomechanists and engineers who want to review the rules or help with real-world validation are very welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
