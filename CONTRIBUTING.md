# Contributing to ReMotion AI

Thank you for considering a contribution. ReMotion AI is an experimental, open-source (Apache-2.0) movement-tracking app for rehabilitation exercises. It is not a medical device, and contributions must keep its claims honest.

By participating you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ground rules

1. **No overclaiming.** Do not add accuracy, clinical-validity or regulatory-compliance claims for the app or any metric. Automated tests run on synthetic sequences; they verify software, not clinical validity.
2. **Privacy first.** No backend, analytics, trackers, CDN assets or third-party requests. The end-to-end suite fails if the app requests a foreign origin, and the CSP in `index.html` blocks it.
3. **No invented values.** Unmeasurable frames are `null`; repetitions that lose tracking are discarded. Do not interpolate or guess.
4. **Descriptive feedback only.** Rules describe what was measured against goals the user configured. They must not tell users to increase range, load or speed, or to continue through pain. Feedback is rule-based; do not add a generative model to produce it.
5. **No real people in the repository.** Do not commit videos, images or pose tracks of real persons, health data, or secrets. Screenshots use the synthetic demo.

## Setup

See [docs/INSTALL.md](docs/INSTALL.md). In short:

```bash
npm ci
npm run dev
```

## Before opening a pull request

```bash
npm run lint
npm run typecheck
npm test
npm run build && npm run test:e2e
```

- Add or update unit tests in `tests/unit` for any engine change.
- Keep UI text bilingual (Spanish and English) through the `t(es, en)` / `L10n` helpers.
- Keep the engine (`src/engine`) free of React and DOM dependencies.
- Update the docs that describe what you changed (see below).

## Changes that need extra care

| Change | Also required |
|---|---|
| Metric definition, filter default, repetition rule, quality threshold | Bump `METRICS_VERSION` in `src/types/index.ts`; update `docs/BIOMECHANICS.md` and `CHANGELOG.md` |
| Persisted entity shape | Bump `SCHEMA_VERSION`; consider import and IndexedDB upgrade; update `docs/DATA_DICTIONARY.md` |
| New signal or exercise | Follow "Extending to other joints" in `docs/ARCHITECTURE.md`; set an honest `status`; add a synthetic script and tests; update `docs/EXERCISE_CATALOG.md` |
| New reference | Add it to `src/data/references.ts` with `verified: 'yes'` only if you checked the record; otherwise `'partial'` with a `note`. Update `docs/EVIDENCE_MATRIX.md` |
| New dependency or model | Check the licence is compatible with Apache-2.0 distribution; update `THIRD_PARTY_NOTICES.md` |
| Safety or clinical wording | Explain the source in the pull request; review by a physiotherapist or other qualified professional is welcome and noted in the PR |

## Exercise status

Use `engine_tested_synthetic` only when automated synthetic tests cover the exercise, `experimental` when the signal is not reliable, and `manual_only` when it cannot be measured with one camera. None of these means clinically evaluated.

## Commits and pull requests

- One topic per pull request, with a description of what changed and why.
- Say how you tested it. If you tested with a real camera or video, describe the setup in words; do not attach footage of people.
- Add an entry under "Unreleased" in `CHANGELOG.md`.

## Reporting bugs and proposing features

Open a GitHub issue. Include browser, device, the exercise and data source (camera, video, demo), and steps to reproduce. Do not attach personal health data or identifiable video. For security or privacy problems follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Licence

Contributions are accepted under the Apache License 2.0, the licence of the project.
