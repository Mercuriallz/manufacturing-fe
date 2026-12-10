import { defineConfig } from 'orval';

/**
 * Kontrak API: OpenAPI backend → tipe + hook TanStack Query + skema Zod.
 * Sumber: env OPENAPI_URL (URL atau path), default salinan yang di-commit di ./openapi/openapi.json.
 * Salin terbaru dari backend dengan `npm run api:sync` sebelum `npm run api:generate`.
 */
const input = { target: process.env.OPENAPI_URL ?? './openapi/openapi.json' };

export default defineConfig({
  api: {
    input,
    output: {
      mode: 'tags-split',
      target: 'src/lib/api/generated/endpoints',
      schemas: 'src/lib/api/generated/model',
      client: 'react-query',
      httpClient: 'fetch',
      clean: true,
      override: {
        mutator: { path: 'src/lib/api/fetcher.ts', name: 'apiFetch' },
      },
    },
  },
  zod: {
    input,
    output: {
      mode: 'tags-split',
      target: 'src/lib/api/generated/zod',
      client: 'zod',
      fileExtension: '.zod.ts',
    },
  },
});
