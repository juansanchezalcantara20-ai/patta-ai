// Re-downloads the pose models and verifies their SHA-256 (see docs/MODEL_CARD.md).
import { createHash } from 'node:crypto';
import { writeFileSync, mkdirSync } from 'node:fs';
const models = {
  lite: '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a',
  full: '4eaa5eb7a98365221087693fcc286334cf0858e2eb6e15b506aa4a7ecdcec4ad',
};
mkdirSync('public/models', { recursive: true });
for (const [name, sha] of Object.entries(models)) {
  const url = `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${name}/float16/latest/pose_landmarker_${name}.task`;
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  const got = createHash('sha256').update(buf).digest('hex');
  if (got !== sha) { console.error(`SHA mismatch for ${name}: ${got}`); process.exit(1); }
  writeFileSync(`public/models/pose_landmarker_${name}.task`, buf);
  console.log(`ok ${name}`);
}
