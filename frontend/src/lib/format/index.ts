import { format, formatDistanceToNowStrict, differenceInCalendarDays } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { formatInTimeZone } from "date-fns-tz";

/** Semua tampilan waktu di Asia/Jakarta, terlepas dari zona waktu perangkat (FE spec §13). */
export const APP_TZ = "Asia/Jakarta";

const asDate = (v: string | Date) => (v instanceof Date ? v : new Date(v));

/** Tanggal kalender (kolom `date` dari API, mis. "2026-01-10") tanpa pergeseran zona waktu. */
export function formatDate(v?: string | null): string {
  if (!v) return "–";
  const ymd = v.slice(0, 10);
  const [y, m, d] = ymd.split("-").map(Number);
  return format(new Date(y, m - 1, d), "d MMM yyyy", { locale: localeId });
}

/** Timestamp (ISO) → "10 Jan 2026, 14.30 WIB". */
export function formatDateTime(v?: string | null): string {
  if (!v) return "–";
  return `${formatInTimeZone(asDate(v), APP_TZ, "d MMM yyyy, HH.mm", { locale: localeId })} WIB`;
}

/** Uang selalu string desimal dari API; tidak pernah di-parseFloat untuk dihitung (aturan emas #9). */
export function formatRupiah(v?: string | null): string {
  if (v === null || v === undefined || v === "") return "–";
  const neg = v.startsWith("-");
  const [intPart, frac = ""] = v.replace("-", "").split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const cents = (frac + "00").slice(0, 2);
  return `${neg ? "-" : ""}Rp${grouped},${cents}`;
}

export function formatQty(v?: string | null, uom?: string): string {
  if (v === null || v === undefined || v === "") return "–";
  const [intPart, frac = ""] = v.split(".");
  const trimmed = frac.replace(/0+$/, "");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${grouped}${trimmed ? "," + trimmed : ""}${uom ? ` ${uom}` : ""}`;
}

/** Sisa waktu ke tenggat: "H-3", "Hari ini", "Terlambat 2 hari". `today` bisa disuntik untuk test. */
export function formatRelativeDeadline(due: string, today: Date = new Date()): string {
  const [y, m, d] = due.slice(0, 10).split("-").map(Number);
  const diff = differenceInCalendarDays(new Date(y, m - 1, d), today);
  if (diff === 0) return "Hari ini";
  return diff > 0 ? `H-${diff}` : `Terlambat ${-diff} hari`;
}

export const formatRelativeTime = (v: string) =>
  formatDistanceToNowStrict(asDate(v), { locale: localeId, addSuffix: true });
