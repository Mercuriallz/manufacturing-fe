import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatQty, formatRupiah } from "./index";
import { agreementStatus, clientStatus, taskStatus } from "./status";

describe("format", () => {
  it("formatDate tidak menggeser tanggal kalender", () => {
    expect(formatDate("2026-03-31")).toBe("31 Mar 2026");
    expect(formatDate(null)).toBe("–");
  });
  it("formatDateTime memakai Asia/Jakarta (UTC 17:00 sudah hari berikutnya)", () => {
    expect(formatDateTime("2026-03-31T17:00:00Z")).toBe("1 Apr 2026, 00.00 WIB");
  });
  it("formatRupiah menerima string desimal tanpa float", () => {
    expect(formatRupiah("1500000.50")).toMatch(/1\.500\.000/);
  });
  it("formatQty tidak melempar untuk string desimal", () => {
    expect(() => formatQty("12.500")).not.toThrow();
  });
});

describe("status labels", () => {
  it("setiap status punya label Indonesia dan tone", () => {
    for (const map of [clientStatus, taskStatus, agreementStatus]) {
      for (const meta of Object.values(map)) {
        expect(meta.label.length).toBeGreaterThan(0);
        expect(meta.tone).toBeTruthy();
      }
    }
  });
});
