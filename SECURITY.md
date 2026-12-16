# Security policy

ReMotion AI is a static, client-side web app with no backend. It is experimental software and is not a medical device.

## Supported versions

| Version | Supported |
|---|---|
| 0.1.x (latest on the default branch) | Yes |

## Reporting a vulnerability

Please report privately through **GitHub private vulnerability reporting**: in the repository, open **Security → Report a vulnerability**. This creates a private advisory visible only to the maintainers.

Do not open a public issue for a security or privacy problem, and do not include real personal or health data, or video of real people, in a report. Include:

- what the problem is and its impact;
- steps to reproduce (browser, version, device);
- a proof of concept if you have one.

This is a volunteer-maintained project; reports are handled on a best-effort basis and no response time is guaranteed. Please allow time for a fix before public disclosure.

## Scope

In scope:

- Anything that makes the app send frames, landmarks, sessions, preferences or videos off the device, or load code or assets from another origin.
- Cross-site scripting or script injection, including through imported JSON files, free-text notes, plan fields or video files.
- Weaknesses in the Content-Security-Policy or the service worker.
- Data that is not removed by "Delete session", "Delete video only" or "Delete all local data".
- Exports that include data the user chose to remove (for example notes or pose tracks when "remove personal" is selected).
- Supply-chain problems in dependencies, the bundled WASM runtime or the pose model files.

Out of scope:

- Accuracy of the measurements. The app makes no accuracy claim; measurement problems are ordinary bugs and belong in public issues.
- Access to data by someone who already controls the user's device, browser profile or installed extensions. Data is stored unencrypted in the browser's IndexedDB and `localStorage`, as is normal for web storage.
- Vulnerabilities in the hosting platform or in the browser itself.
- Files after the user has exported and shared them.

## Security design

| Area | As implemented |
|---|---|
| Backend | None. No accounts, API, analytics or trackers |
| Processing | Pose estimation runs in the browser with self-hosted WASM and model files |
| Network | CSP in `index.html`: `default-src 'self'`; `script-src 'self' 'wasm-unsafe-eval'`; `style-src 'self' 'unsafe-inline'`; `img-src 'self' data: blob:`; `media-src 'self' blob:`; `connect-src 'self' blob: data:`; `worker-src 'self' blob:`; `object-src 'none'`; `base-uri 'self'`; `form-action 'none'`. An end-to-end test fails if any request leaves the local origin |
| Storage | IndexedDB database `remotion-ai` (sessions, videos, plan) and `localStorage` key `remotion.prefs.v1`, on the user's device only |
| Video | Not recorded or stored unless the user opts in |
| Service worker | Handles same-origin GET requests only; caches the app shell, models and WASM |
| Import | Only records with the current `schemaVersion` and the required fields are accepted; imported sessions never reference a video |
| Model integrity | `scripts/fetch-models.mjs` verifies the SHA-256 of both model files |
| Camera | Requested only when the user starts a live session; requires a secure context (HTTPS or localhost) |

`'wasm-unsafe-eval'` is required to run the MediaPipe WebAssembly runtime. `'unsafe-inline'` applies to styles only.

## Secrets

The project needs no secrets, tokens or API keys. None may be committed. If you find one in the repository or its history, report it privately as above.

## Privacy note

Movement data, pose tracks, self-reported pain and notes are health-related and sensitive. The project makes no claim of compliance with any data-protection or health-data regulation. Anyone deploying the app for other people is responsible for their own legal assessment.
