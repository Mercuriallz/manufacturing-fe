"use client";

import { Input } from "@/components/ui/input";

/**
 * Input angka desimal. Nilai disimpan sebagai string dengan titik desimal (kontrak API, aturan emas #9),
 * tidak pernah diubah menjadi number. Koma diterima sebagai pemisah desimal dan diubah ke titik.
 */
export function DecimalInput({
  id, value, onChange, maxFraction = 2, placeholder, required, ariaLabel,
}: { id?: string; value: string; onChange: (v: string) => void; maxFraction?: number; placeholder?: string; required?: boolean; ariaLabel?: string }) {
  return (
    <Input
      id={id}
      aria-label={ariaLabel}
      inputMode="decimal"
      autoComplete="off"
      required={required}
      placeholder={placeholder}
      value={value}
      onChange={(e) => {
        const raw = e.target.value.replace(",", ".");
        const re = new RegExp(`^\\d*(\\.\\d{0,${maxFraction}})?$`);
        if (re.test(raw)) onChange(raw);
      }}
    />
  );
}

/** String desimal valid untuk dikirim (tanpa titik di ujung); kosong → undefined. */
export const decimalOrUndefined = (v: string): string | undefined => {
  const t = v.trim().replace(/\.$/, "");
  return t === "" ? undefined : t;
};
