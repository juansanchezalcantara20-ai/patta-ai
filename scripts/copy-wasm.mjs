// Copies the MediaPipe WASM runtime from node_modules into public/wasm so the
// app is fully self-hosted (no CDN requests at runtime).
import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'node_modules/@mediapipe/tasks-vision/wasm');
const dst = resolve(root, 'public/wasm');
if (!existsSync(src)) { console.error('MediaPipe wasm not found; run npm ci'); process.exit(1); }
mkdirSync(dst, { recursive: true });
cpSync(src, dst, { recursive: true });
console.log('[copy-wasm] MediaPipe WASM runtime copied to public/wasm');
