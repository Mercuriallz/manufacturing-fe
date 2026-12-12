import type { ApiReason } from "./fetcher";

const hasLink = (r: ApiReason) => !!r.ref;

/**
 * Alasan yang layak ditampilkan di bawah judul error. Backend sering mengisi `message` sama persis dengan satu-satunya
 * alasan; menampilkannya dua kali hanya membuat bising. Alasan yang punya tautan (`ref`) tetap ditampilkan.
 */
export function reasonsToShow(message: string, reasons: ApiReason[]): ApiReason[] {
  if (reasons.length === 1 && reasons[0].message === message && !hasLink(reasons[0])) return [];
  return reasons;
}
