// Salin OpenAPI terbaru dari backend. Path backend: env BACKEND_OPENAPI_PATH, default ../backend/openapi/openapi.json
// (layout monorepo), atau ../../project/backend/openapi/openapi.json bila repo FE di-clone terpisah.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const candidates = [
  process.env.BACKEND_OPENAPI_PATH,
  '../backend/openapi/openapi.json',
  '../../project/backend/openapi/openapi.json',
].filter(Boolean);
const src = candidates.map((p) => resolve(p)).find((p) => existsSync(p));
if (!src) {
  console.error('openapi.json backend tidak ditemukan. Set BACKEND_OPENAPI_PATH.');
  process.exit(1);
}
const dest = resolve('openapi/openapi.json');
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
console.log(`OpenAPI disalin dari ${src}`);
