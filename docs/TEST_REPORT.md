# Test report

Date: 2026-12-16 · Commit under test: the tree in which this file was first committed · Environment: Linux container, Node 22, headless Chromium (Playwright 1.63), software GL.

These are the actual results of the runs described. Nothing here is clinical validation — see [VALIDATION_PROTOCOL.md](VALIDATION_PROTOCOL.md).

## 1. Static checks
| Check | Result |
|---|---|
| `tsc --noEmit` | 0 errors |
| `eslint .` | 0 errors, 0 warnings |
| `npm audit` | 0 known vulnerabilities at the time of the run |
| `vite build` | Succeeds. Largest chunks: ~436 kB (charts), ~302 kB (app shell), ~217 kB (session + pose runtime), before gzip |

## 2. Unit tests (Vitest) — 85 / 85 passed
| File | Tests | What is checked |
|---|---|---|
| `geometry.test.ts` | 7 | Known angles, degenerate segments, aspect-ratio conversion, sign conventions |
| `filters.test.ts` | 4 | One Euro and EMA behaviour |
| `repCounter.test.ts` | 10 | Complete reps, low amplitude, sub-threshold noise, pause with ripple, no full return, tracking loss, short dropouts, spikes, slow/fast, unfinished rep at end |
| `analyzer.test.ts` | 38 | Each engine-tested exercise on both sides: exact count of 6 synthetic reps and amplitude MAE < 2 units with landmark noise; experimental engines noise-free only; portrait vs landscape; camera roll; occlusion; no person; heavy noise (±1); balance hold; 12 fps |
| `scoring.test.ts` | 6 | Score components, weights, "not evaluable", no bonus for exceeding the target |
| `intake.test.ts` | 13 | Report keyword reader (Spanish/English, resisted vs active, restricted mentions not proposed, precaution sentences quoted, no invented exercises) and orientation rules (nothing shown with red flags, without assessment or in the first 3 days; elapsed time or session count never unlock exercises on their own) |
| `analytics.test.ts` | 7 | Comparability rules, trends, adherence, bilateral comparison |

**A negative result we keep on purpose:** the test *"experimental frontal foot signal is NOT reliable under realistic noise"* passes — i.e. the inversion/eversion signal fails to calibrate/count reliably when landmark noise is added. Those exercises therefore stay *experimental* and offer manual logging.

## 3. End-to-end tests (Playwright, Chromium) — 10 / 10 passed
1. No request leaves the app's origin on any main page.
2. Onboarding and consent gate.
3. Demo session → results → per-repetition CSV → JSON → dashboard → comparator → stored count.
4. Annotated video export produces a real media file whose magic bytes match its extension.
5. Plan gating (real capture disabled until an exercise is in a confirmed plan) and manual logging.
6. Camera permission denied → explanatory message, no crash.
7. Delete all local data.
8. Intake: a text PDF built in the test is read by pdf.js in the page, exercises are detected, a restricted one is left unticked, the plan becomes an unconfirmed draft, real capture stays locked, and the report text is not persisted.
9. Exercise animation renders; the countdown setting is reflected in the session setup.
10. axe-core (WCAG 2.0/2.1/2.2 A+AA tags): no serious or critical violations on 11 pages, light and dark.

*Flakiness found and fixed:* test 8 intermittently reported a colour-contrast violation because contrast was sampled while the theme colour transition was still running. The test now emulates reduced motion and waits for the theme to settle. It then passed in repeated runs.

## 4. Real pose model (MediaPipe, in-browser) — 2 / 2 passed
Input: a 6-second, 30 fps video built from **one still photograph** of a standing person (and the same frames as a fake webcam stream). The media is not in the repository (third-party image, identifiable person).

| Route | Result |
|---|---|
| Uploaded video (`balance_double`) | 181 / 181 frames measurable, coverage 1.00, mean landmark confidence 0.996, analysed duration 6000 ms (matches the file), hold 4500 ms after calibration, sway RMS 0.09 % of leg length (model jitter on a static image), GPU delegate reported |
| Live camera (`getUserMedia` with a fake device) | Stream opened, countdown shown with *Finish* disabled and then hidden, landmarks detected, skeleton overlay drawn, HUD reached "measuring", session saved |

**What this does and does not show.** It shows that the real model loads from the app's own origin, runs on both capture routes, and that timestamps, quality gating, calibration and persistence work with real model output. It does **not** show angle accuracy or repetition counting on a real moving person: no such video with a suitable licence was available in the build environment.

Wall time for the 181-frame analysis was about 80 s in headless software rendering. This is not representative of a phone or laptop with a GPU; **no performance benchmark on real devices has been run.**

## 4b. Deployment check
On 2026-12-16 the GitHub Actions run for the deploy commit finished with `verify` and `deploy` green. The published site at https://juansanchezalcantara20-ai.github.io/patta-ai/ returned HTTP 200, the synthetic demo flow ran through to the results page in headless Chromium, and the deployed pose models matched the SHA-256 of the files in the repository. Camera capture on the deployed site has not been exercised on a physical device.

## 5. Not tested
- The report reader on real medical reports. It is a keyword matcher tested on short invented texts; real reports vary widely in wording and it will miss or mislabel items. Scanned PDFs and photos are not readable (no OCR).
- The orientation rules have not been reviewed by a physiotherapist.
- Real people performing the exercises; any comparison with goniometer, inclinometer, IMU or motion capture.
- Safari / iOS, Firefox, Android Chrome on physical devices (only desktop Chromium was automated).
- iPhone HEVC/HDR recordings (decoding depends on the browser; the app reports an error if the browser cannot decode the file).
- MP4 output of the annotated video (Chromium in this environment produced WebM; the app picks MP4 only where the browser's `MediaRecorder` supports it, and always names the file after the real container).
- Screen readers and a manual WCAG audit.
- Long sessions / storage quota behaviour with many stored videos.

## 6. How to reproduce
```bash
npm ci
npm run lint && npm run typecheck && npm test
npm run build && npx playwright test tests/e2e/app.spec.ts --trace off
# optional, with your own media:
REAL_VIDEO=/path/video.mp4 FAKE_CAMERA_FILE=/path/video.y4m npx playwright test tests/e2e/real-model.spec.ts --trace off
```
