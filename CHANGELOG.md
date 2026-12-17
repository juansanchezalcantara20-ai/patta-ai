# Changelog

All notable changes to this project are documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project aims to follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Methodology changes are tracked separately by `METRICS_VERSION`; persisted data shape by `SCHEMA_VERSION` (see `docs/DATA_DICTIONARY.md`).

## [Unreleased]

### Added
- **My case and report** (`/intake`): self-reported injury context (date, side, therapy sessions, weight bearing, pain, warning signs) stored only on the device.
- On-device report reader: extracts the text of a PDF (pdf.js, no upload, no OCR) or pasted text, lists the catalogue exercises it mentions with the quoted sentence, flags mentions that carry a restriction, and quotes sentences that look like precautions. The report text is never stored.
- Experimental, conservative orientation: exercise groups commonly included by clinical guidelines, shown according to self-reported tolerance, to discuss with a professional. Nothing is shown with warning signs, without a professional assessment, or in the first three days.
- Selected exercises go to the plan as an unconfirmed **draft**; real capture stays locked until the user confirms a professional indicated them.
- Looping schematic animation of each exercise (exercise sheet and session setup), with pause control and reduced-motion support.
- Configurable countdown (0–15 s, default 5) before a live camera capture starts measuring and recording, with optional beeps.

## [0.1.0] - 2026-12-16

First public release. Experimental; not a medical device; not clinically evaluated. `METRICS_VERSION` 1.0.0, `SCHEMA_VERSION` 1.

### Added

- **App shell.** Static React + TypeScript + Vite single-page app with hash routing and a relative base path; bilingual UI (Spanish and English); light, dark and system themes; web app manifest and a service worker for offline caching of the shell, models and WASM.
- **Pose estimation.** MediaPipe Pose Landmarker (lite and full models, 33 landmarks) running on-device behind a `PoseProvider` interface, with self-hosted WASM and model files, GPU delegate with CPU fallback, and consistent subject selection when more than one person is visible.
- **Capture sources.** Live camera, recorded-video analysis by seeking to real media timestamps at 30 Hz (up to 5 minutes), a synthetic demo, and manual logging.
- **Engine.** Per-frame quality checks (visibility, framing, size), jump gating, One Euro / EMA / no filter on landmarks with raw and filtered series kept, pixel-space geometry using `atan2`, eleven image-plane signals, automatic still-posture calibration, a repetition state machine with hysteresis and tracking-loss handling, hold-mode sway metrics, per-repetition compensation checks, and a capture-quality grade.
- **Exercise catalogue.** 21 ankle-rehabilitation exercises: 14 with engines tested on synthetic sequences, 6 experimental, 1 manual-only.
- **Feedback and score.** Rule-based observations carrying metric, rule, threshold, evidence and confidence, including safety observations from self-reported pain; an experimental Movement Quality Score with editable weights.
- **Plan and consent.** Onboarding with explicit consent; a user-recorded plan with professional attestation that gates real captures and manual logs.
- **Results and analytics.** Results page with signal chart, repetition comparison, synchronised replay and capture quality; dashboard with adherence, trends, self-reported pain, coverage and descriptive bilateral comparison; session comparison; comparability rules based on exercise, side, metrics version, synthetic flag, source and capture grade.
- **Exports.** Repetitions CSV, sessions CSV, JSON export and import, printable report, and annotated video rendered on-device (MP4 when the browser supports it, otherwise WebM) with optional face blur.
- **Privacy.** Local-only storage (IndexedDB and `localStorage`), opt-in video storage, export option that removes personal notes and pose data, per-session and full deletion, restrictive Content-Security-Policy, no third-party requests.
- **Science page.** In-app limitations, signal definitions, evidence matrix and references with verification status.
- **Tests.** Vitest unit tests for geometry, filters, repetition counting, the analyzer, scoring, feedback wording, analytics and exports, run on synthetic sequences; Playwright end-to-end tests including network isolation, plan gating, camera-permission denial, data deletion and an axe accessibility scan; optional tests with the real pose model driven by user-supplied media.
- **Documentation.** Architecture, data dictionary, biomechanics, exercise catalogue, evidence matrix, installation and user guide.

### Known limitations

- No comparison against goniometry, inclinometry or marker-based motion capture, and no study with real subjects.
- Measurements are 2D image-plane estimates; heel and forefoot landmarks are the least stable.
- Inversion and eversion signals are experimental and not reliable under realistic landmark noise.
- Inference runs on the main thread.
- Thresholds and score weights are engineering defaults, not clinically derived.
