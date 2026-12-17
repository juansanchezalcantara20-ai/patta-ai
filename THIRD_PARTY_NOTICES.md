# Third-party notices

ReMotion AI is licensed under Apache-2.0 (see `LICENSE`). It depends on the third-party components below. Licences were read from each package's `package.json` in `node_modules` at the versions installed for release 0.1.0; each package's own licence file is authoritative.

## Runtime dependencies (shipped in the build)

| Package | Version | Licence | Use |
|---|---|---|---|
| `react` | 19.3.1 | MIT | UI |
| `react-dom` | 19.3.1 | MIT | UI rendering |
| `react-router-dom` | 7.18.7 | MIT | Hash routing |
| `recharts` | 3.11.3 | MIT | Charts |
| `idb` | 8.0.4 | ISC | IndexedDB wrapper |
| `lucide-react` | 1.93.0 | ISC | Icons |
| `pdfjs-dist` | 6.5.438 | Apache-2.0 | On-device text extraction from PDF reports (Mozilla pdf.js) |
| `@mediapipe/tasks-vision` | 1.4.0 | Apache-2.0 | Pose Landmarker API and WASM runtime (copied to `public/wasm` at build time; the package ships its own `LICENSE` and `NOTICE`) |

Transitive dependencies of these packages are bundled under their own licences; see `package-lock.json` and each package in `node_modules`.

## Pose models

| File | Source | Licence |
|---|---|---|
| `public/models/pose_landmarker_lite.task` | Google MediaPipe Pose Landmarker (BlazePose GHUM 3D), float16 | Apache-2.0, per the BlazePose GHUM 3D model card |
| `public/models/pose_landmarker_full.task` | Google MediaPipe Pose Landmarker (BlazePose GHUM 3D), float16 | Apache-2.0, per the BlazePose GHUM 3D model card |

The files are redistributed unmodified. `scripts/fetch-models.mjs` records the download location and the SHA-256 of each file.

The model card states that the model is not intended for human life-critical decisions. ReMotion AI follows that restriction: it is experimental, is not a medical device, and its output must not be used for diagnosis or treatment decisions.

Reference: Bazarevsky V, et al. BlazePose: On-device Real-time Body Pose tracking. arXiv:2006.10204, 2020.

## Development dependencies (not shipped)

Used for building, linting and testing only.

| Licence | Packages |
|---|---|
| MIT | `vite`, `vitest`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `globals`, `@types/node`, `@types/react`, `@types/react-dom` |
| Apache-2.0 | `typescript`, `@playwright/test`, `fake-indexeddb` |
| MPL-2.0 | `@axe-core/playwright` |

Tailwind CSS generates the stylesheet included in the build.

## Methods

The One Euro filter is implemented from the published description (Casiez, Roussel, Vogel, CHI 2012); no third-party filter code is included.

## Inspiration

The "Form Check con IA" concept by Miss Yera (@soymissyera) — a guide to analysing training videos with pose detection, repetition counting and annotated video — inspired this project. This is concept inspiration only: ReMotion AI is an original, independent implementation and reuses none of its code or content.
