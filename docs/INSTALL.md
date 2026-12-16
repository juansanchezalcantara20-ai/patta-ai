# Installation and deployment

ReMotion AI is a static web app. There is no server component, database or API key to configure.

## 1. Prerequisites

| Requirement | Notes |
|---|---|
| Node.js 22 and npm | Version used for development |
| A current browser with WebAssembly (and WebGL for the GPU delegate) | The pose model tries the GPU delegate first and falls back to CPU. The automated end-to-end tests run on Chromium only |
| Camera (optional) | Only for live sessions. Video-file analysis and the demo need none |
| Chromium for Playwright (optional) | Only for end-to-end tests: `npx playwright install chromium` |

## 2. Install and run

```bash
git clone https://github.com/juansanchezalcantara20-ai/patta-ai.git
cd patta-ai
npm ci
npm run dev
```

`npm run dev` first runs `scripts/copy-wasm.mjs`, which copies the MediaPipe WASM runtime from `node_modules/@mediapipe/tasks-vision/wasm` to `public/wasm` (that folder is git-ignored), then starts the Vite dev server. Open the URL Vite prints.

The pose models are served from `public/models/` (`pose_landmarker_lite.task`, `pose_landmarker_full.task`). No CDN is used at runtime.

## 3. Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Copy WASM, start the dev server |
| `npm run build` | Copy WASM, type-check (`tsc --noEmit`), build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript without emitting |
| `npm test` | Unit tests (Vitest, `tests/unit/**/*.test.ts`, Node environment) |
| `npm run test:e2e` | End-to-end tests (Playwright, `tests/e2e`) |
| `npm run fetch-models` | Re-download the two pose models and verify their SHA-256 |

## 4. Tests

### Unit tests

```bash
npm test
```

They exercise geometry, filters, the repetition state machine, the analyzer, scoring, feedback wording, analytics and exports. Engine tests run on **synthetic sequences** from `src/engine/pose/synthetic.ts`. They verify that the software behaves as specified; they are not evidence of accuracy on real people.

### End-to-end tests

```bash
npm run build
npx playwright install chromium   # first time only
npm run test:e2e
```

Playwright starts `npm run preview` on `http://127.0.0.1:4173` (or reuses a server already running there), so build first. The suite uses the synthetic demo and covers: no third-party network requests, the onboarding gate, the demo → results → export → dashboard flow, annotated-video export, plan gating and manual logging, denied camera permission, deleting all data, and an axe accessibility scan (no serious or critical violations) in light and dark mode.

Chromium is launched with a fake media device. Set `PW_CHROMIUM` to use a specific Chromium executable.

### Optional: tests with the real pose model

`tests/e2e/real-model.spec.ts` runs MediaPipe in the browser. Both tests are **skipped** unless you provide media through environment variables. No media is stored in the repository.

| Variable | Value | Test that uses it |
|---|---|---|
| `REAL_VIDEO` | Path to a video file showing a full-body person standing still. The test expects about 6 s of footage (analysed duration within 250 ms of 6000 ms), coverage above 0.9 and a hold longer than 3 s | Recorded-video route on `balance_double` |
| `FAKE_CAMERA_FILE` | Path to a `.y4m` file with the same kind of content. It is passed to Chromium as `--use-file-for-fake-video-capture`, so it is served as the webcam | Live-camera route on `balance_double`: waits for the HUD to reach `tracking`, then saves |

```bash
REAL_VIDEO=/path/video.mp4 FAKE_CAMERA_FILE=/path/video.y4m npm run test:e2e
```

These tests check that the pipeline runs end to end with the real model. They do not measure accuracy.

## 5. Pose models

```bash
npm run fetch-models
```

Downloads `pose_landmarker_lite` and `pose_landmarker_full` (float16) from Google's MediaPipe model storage into `public/models/` and aborts if a file's SHA-256 does not match the hash pinned in `scripts/fetch-models.mjs`. Needed only if the model files are missing or you want to re-verify them; it requires network access.

## 6. HTTPS and the camera

Browsers expose `getUserMedia` only in a secure context. The camera works on `http://localhost` / `127.0.0.1` during development and on HTTPS in production. Opening the app over plain HTTP on another host (for example a LAN IP from a phone) leaves the camera unavailable; video-file analysis and the demo still work. GitHub Pages serves over HTTPS.

The service worker (`public/sw.js`) is registered only in production builds. It caches models and WASM cache-first and the rest of the app network-first, for same-origin GET requests only.

## 7. Deploying to GitHub Pages

The build uses a relative base (`base: './'`) and hash routing, so `dist/` works under any sub-path without configuration.

Deployment is automated by the workflow `.github/workflows/deploy.yml`. To enable it:

1. Push the repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Run the workflow as its triggers define (see the file) and wait for it to finish; the Pages URL appears in the workflow run and in Settings → Pages. For this repository the default project-site address is `https://juansanchezalcantara20-ai.github.io/patta-ai/`.

Note: GitHub Pages for a **private** repository requires a paid GitHub plan. On a free plan the repository must be public for Pages to work.

### Any other static host

```bash
npm run build
```

Upload the contents of `dist/` to any static host that serves over HTTPS. The Content-Security-Policy is set in `index.html` through a `<meta>` tag, so no server headers are required. Keep `models/` and `wasm/` next to `index.html`.

## 8. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `MediaPipe wasm not found; run npm ci` | Dependencies are not installed; run `npm ci` |
| "The pose model could not be loaded" | WebAssembly/WebGL could not start, or `public/models` / `public/wasm` are missing. Try another browser, the lite model in Settings, or `npm run fetch-models` |
| "Unsupported browser" on the camera screen | Not a secure context, or the browser lacks `getUserMedia` |
| "This browser cannot decode the video" | Codec not supported by the browser (for example some HEVC/HDR files). Re-export as H.264 or use a browser that decodes it |
| E2E tests cannot connect | `dist/` is missing; run `npm run build` first |
