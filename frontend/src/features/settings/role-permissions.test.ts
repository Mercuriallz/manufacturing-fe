import { describe, expect, it } from "vitest";
import { buildPermissions, MODULES, parseAll, parseModule, summarize, type ModuleState, type Perm } from "./role-permissions";

const ORIGINAL: Perm[] = [
  { module: "clients", action: "manage", scope: "all" },
  { module: "clients", action: "view", scope: "all" },
  { module: "bpom", action: "view", scope: "assigned" },
  { module: "bpom", action: "verify", scope: "all" },
  { module: "approvals", action: "submit", scope: "all" },
  { module: "approvals", action: "view", scope: "own" },
];

describe("role-permissions", () => {
  it("membaca tingkat, cakupan, dan hak khusus per modul", () => {
    expect(parseModule(ORIGINAL, "clients")).toMatchObject({ level: "manage", scope: "all" });
    expect(parseModule(ORIGINAL, "bpom")).toMatchObject({ level: "view", scope: "assigned", flags: { verify: true } });
    expect(parseModule(ORIGINAL, "qc")).toMatchObject({ level: "none" });
  });

  it("tanpa perubahan, hasil simpan sama persis dengan aslinya", () => {
    const out = buildPermissions(ORIGINAL, parseAll(ORIGINAL));
    expect(out).toHaveLength(ORIGINAL.length);
    expect(out).toEqual(expect.arrayContaining(ORIGINAL));
  });

  it("mengubah satu modul tidak menyentuh modul lain", () => {
    const next = parseAll(ORIGINAL);
    next.clients = { ...next.clients, level: "view" };
    const out = buildPermissions(ORIGINAL, next);
    expect(out.filter((p) => p.module === "clients")).toEqual([{ module: "clients", action: "view", scope: "all" }]);
    expect(out.filter((p) => p.module === "bpom")).toHaveLength(2);
  });

  it("Kelola menghasilkan manage + view; tanpa akses menghapus modul", () => {
    const next = parseAll(ORIGINAL);
    next.qc = { level: "manage", scope: "assigned", flags: { verify: false, approve: false, submit: false, delegate: false }, menu: false };
    next.bpom = { ...next.bpom, level: "none", flags: { verify: false, approve: false, submit: false, delegate: false }, menu: false };
    const out = buildPermissions(ORIGINAL, next);
    expect(out.filter((p) => p.module === "qc")).toEqual([
      { module: "qc", action: "manage", scope: "assigned" },
      { module: "qc", action: "view", scope: "assigned" },
    ]);
    expect(out.some((p) => p.module === "bpom")).toBe(false);
  });

  it("usulkan tanpa lihat otomatis diberi lihat milik sendiri", () => {
    const next = parseAll([]);
    next.documents = { level: "none", scope: "all", flags: { verify: false, approve: false, submit: true, delegate: false }, menu: false };
    expect(buildPermissions([], next).filter((p) => p.module === "documents")).toEqual([
      { module: "documents", action: "submit", scope: "all" },
      { module: "documents", action: "view", scope: "own" },
    ]);
  });

  it("menu dibaca dan ditulis terpisah dari izin data", () => {
    const orig: Perm[] = [{ module: "clients", action: "view", scope: "all" }];
    expect(parseModule(orig, "clients").menu).toBe(false);
    const next = parseAll(orig);
    next.clients = { ...next.clients, menu: true };
    expect(buildPermissions(orig, next).filter((p) => p.module === "clients")).toEqual([
      { module: "clients", action: "view", scope: "all" },
      { module: "clients", action: "menu", scope: "all" },
    ]);
    next.clients = { ...next.clients, level: "none", menu: true };
    expect(buildPermissions(orig, next).filter((p) => p.module === "clients")).toEqual([{ module: "clients", action: "menu", scope: "all" }]);
  });

  it("izin modul yang tidak dikenal layar tetap dipertahankan, dan ringkasan terbaca", () => {
    const extra: Perm[] = [{ module: "modul_baru", action: "view", scope: "all" }];
    expect(buildPermissions(extra, parseAll(extra))).toEqual(extra);
    const st: ModuleState = { level: "manage", scope: "assigned", flags: { verify: false, approve: true, submit: false, delegate: false }, menu: false };
    expect(summarize(st)).toBe("Kelola · Hanya yang ditugaskan · Setujui · tidak di menu");
    expect(summarize(parseModule([], "qc"))).toBe("Tanpa akses · tidak di menu");
    expect(MODULES).toHaveLength(21);
  });
});
