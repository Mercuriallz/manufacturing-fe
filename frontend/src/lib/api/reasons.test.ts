import { describe, expect, it } from "vitest";
import { reasonsToShow } from "./reasons";

describe("reasonsToShow", () => {
  it("menyembunyikan satu-satunya alasan yang sama persis dengan judul", () => {
    expect(reasonsToShow("Tanggal wajib diisi.", [{ code: "X", message: "Tanggal wajib diisi." }])).toEqual([]);
  });
  it("tetap menampilkan alasan yang berbeda dari judul", () => {
    const r = [{ code: "A", message: "QC belum lulus." }, { code: "B", message: "Pelunasan belum lunas." }];
    expect(reasonsToShow("Penyerahan belum dapat dibuat.", r)).toEqual(r);
  });
  it("tetap menampilkan satu alasan bila judulnya berbeda", () => {
    const r = [{ code: "A", message: "QC belum lulus." }];
    expect(reasonsToShow("Penyerahan belum dapat dibuat.", r)).toEqual(r);
  });
  it("tetap menampilkan alasan bertautan walau teksnya sama, supaya tautan 'Lihat' tidak hilang", () => {
    const r = [{ code: "A", message: "Sama.", ref: { type: "deliveries", id: "1" } }];
    expect(reasonsToShow("Sama.", r)).toEqual(r);
  });
});
