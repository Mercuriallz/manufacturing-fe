/**
 * Mutator Orval: satu-satunya pintu keluar ke backend (CLAUDE.md FE). Cookie sesi httpOnly dikirim otomatis
 * (`credentials: 'include'`, satu origin lewat rewrites /api/*); token CSRF double-submit dibaca dari cookie `csrf`.
 * Respons non-2xx dilempar sebagai ApiError berformat standar BE spec §6.3.
 */
export interface ApiReason {
  code: string;
  message: string;
  ref?: { type: string; id: string };
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly reasons: ApiReason[] = [],
    readonly details: { path: string; message: string }[] = [],
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
  get isBusinessRule() {
    return this.status === 422;
  }
}

const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function csrfToken(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  return document.cookie
    .split('; ')
    .find((c) => c.startsWith('csrf='))
    ?.slice('csrf='.length);
}

/** Hook global untuk 401 (diatur oleh SessionProvider): redirect ke /login?next=… */
let onUnauthorized: (() => void) | undefined;
export const setUnauthorizedHandler = (fn?: () => void) => {
  onUnauthorized = fn;
};

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (UNSAFE.has(method)) {
    const csrf = csrfToken();
    if (csrf) headers.set('x-csrf-token', csrf);
    // Idempotency-Key per submit mencegah klik ganda (FE spec §8); backend menggunakannya untuk aksi keuangan.
    if (!headers.has('Idempotency-Key')) headers.set('Idempotency-Key', crypto.randomUUID());
  }

  const res = await fetch(url, { ...options, headers, credentials: 'include' });
  const text = res.status === 204 ? '' : await res.text();
  const body: unknown = text ? safeJson(text) : undefined;

  if (!res.ok) {
    if (res.status === 401) onUnauthorized?.();
    const e = (body ?? {}) as {
      code?: string;
      error?: string;
      message?: string;
      reasons?: ApiReason[];
      details?: { path: string; message: string }[];
      requestId?: string;
    };
    throw new ApiError(
      res.status,
      e.code ?? e.error ?? `HTTP_${res.status}`,
      e.message ?? 'Terjadi kesalahan pada server.',
      e.reasons,
      e.details,
      e.requestId,
    );
  }
  // Bentuk yang diharapkan Orval (httpClient: fetch): { data, status, headers }
  return { data: body, status: res.status, headers: res.headers } as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
