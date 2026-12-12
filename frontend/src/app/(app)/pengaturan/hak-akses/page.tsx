"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { FormDialog, SELECT } from "@/features/master/form-dialog";
import {
  buildPermissions, FLAG_LABEL, FLAGS, LEVEL_LABEL, MODULES, parseAll, SCOPE_LABEL, sameState, summarize,
  type Level, type ModuleState, type Perm, type Scope,
} from "@/features/settings/role-permissions";
import { useUsersRoles, useUsersSetPermissions } from "@/lib/api/generated/endpoints/users/users";
import { invalidateUsers } from "@/lib/query-keys";

/**
 * Hak akses modul per peran (FR-UA-03). Hanya Direktur yang dapat mengubah; backend memeriksa ulang dan mengunci agar
 * Direktur tidak kehilangan akses konfigurasi. Menu dan tombol di seluruh aplikasi mengikuti izin ini.
 */
export default function RolePermissionsPage() {
  const roles = useUsersRoles();
  const [roleId, setRoleId] = useState("");
  const [edits, setEdits] = useState<{ key: string; mods: Record<string, ModuleState> }>({ key: "", mods: {} });
  const [confirming, setConfirming] = useState(false);
  const save = useUsersSetPermissions();
  const qc = useQueryClient();

  const list = roles.data?.data;
  const role = list?.find((r) => r.id === roleId) ?? list?.[0];
  const original = useMemo<Perm[]>(() => (role?.rolePermissionsByRole ?? []) as Perm[], [role]);
  const baseline = useMemo(() => parseAll(original), [original]);
  // Suntingan hanya berlaku untuk peran dan data izin yang sedang tampil; ganti peran atau data baru = mulai dari izin tersimpan.
  const editKey = `${role?.id}:${JSON.stringify(original)}`;
  const draft: Record<string, ModuleState> = { ...baseline, ...(edits.key === editKey ? edits.mods : {}) };

  if (roles.isPending) return <PageSkeleton />;
  if (roles.isError) return <ErrorState error={roles.error} onRetry={() => roles.refetch()} />;
  if (!role || !list) return null;

  const changed = MODULES.filter((m) => !sameState(draft[m.key], baseline[m.key]));
  const set = (key: string, patch: Partial<ModuleState>) => setEdits({ key: editKey, mods: { ...draft, [key]: { ...draft[key], ...patch } } });

  return (
    <>
      <PageHeader title="Hak Akses Modul" description="Atur per peran: modul apa yang tampil di menu, dan seberapa jauh akses datanya. Menu hanya menampilkan modul yang dicentang; peran tetap bisa membaca data modul lain bila izinnya ada (mis. daftar klien saat membuat perjanjian)." />
      <div role="tablist" aria-label="Pilih peran" className="mb-4 flex flex-wrap gap-2">
        {list.map((r) => (
          <Button key={r.id} role="tab" aria-selected={r.id === role.id} size="sm" variant={r.id === role.id ? "default" : "outline"}
            onClick={() => { setRoleId(r.id); }}>{r.name}</Button>
        ))}
      </div>
      <ul className="space-y-2">
        {MODULES.map((m) => {
          const st = draft[m.key];
          const dirty = !sameState(st, baseline[m.key]);
          return (
            <li key={m.key} className={`grid gap-3 rounded-lg border p-3 md:grid-cols-[minmax(0,1.2fr)_8.5rem_12rem_minmax(0,1.1fr)_7rem] md:items-center ${dirty ? "border-primary bg-primary/5" : ""}`}>
              <div className="min-w-0">
                <p className="font-medium">{m.label}{dirty && <span className="ml-2 text-xs font-normal text-primary">diubah</span>}</p>
                <p className="text-xs text-muted-foreground">{m.hint}</p>
                <p className="mt-0.5 text-xs text-muted-foreground md:hidden">Saat ini: {summarize(baseline[m.key])}</p>
              </div>
              <select aria-label={`Tingkat akses ${m.label}`} className={SELECT} value={st.level} onChange={(e) => set(m.key, { level: e.target.value as Level })}>
                {(Object.keys(LEVEL_LABEL) as Level[]).map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
              </select>
              <select aria-label={`Cakupan data ${m.label}`} className={SELECT} value={st.scope} disabled={st.level === "none"} onChange={(e) => set(m.key, { scope: e.target.value as Scope })}>
                {(Object.keys(SCOPE_LABEL) as Scope[]).map((s) => <option key={s} value={s}>{SCOPE_LABEL[s]}</option>)}
              </select>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                {FLAGS.map((f) => (
                  <label key={f} className="flex items-center gap-1.5">
                    <input type="checkbox" checked={st.flags[f]} onChange={(e) => set(m.key, { flags: { ...st.flags, [f]: e.target.checked } })} />
                    {FLAG_LABEL[f]}
                  </label>
                ))}
              </div>
              <label className="flex items-center gap-1.5 text-sm font-medium">
                <input type="checkbox" checked={st.menu} onChange={(e) => set(m.key, { menu: e.target.checked })} />
                Tampil di menu
              </label>
            </li>
          );
        })}
      </ul>
      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center justify-between gap-2 border-t bg-background/95 py-3 backdrop-blur">
        <p className="text-sm text-muted-foreground">{changed.length === 0 ? "Belum ada perubahan." : `${changed.length} modul diubah untuk peran ${role.name}.`}</p>
        <div className="flex gap-2">
          <Button variant="outline" disabled={changed.length === 0} onClick={() => setEdits({ key: editKey, mods: {} })}>Batalkan perubahan</Button>
          <Button disabled={changed.length === 0} onClick={() => setConfirming(true)}>Simpan hak akses</Button>
        </div>
      </div>
      {confirming && (
        <FormDialog
          title={`Simpan hak akses ${role.name}`}
          description="Semua pengguna berperan ini akan keluar otomatis dan harus masuk lagi supaya izin barunya berlaku."
          submitLabel="Simpan"
          onClose={() => setConfirming(false)}
          onSubmit={async () => {
            await save.mutateAsync({ id: role.id, data: { permissions: buildPermissions(original, draft) as never } });
            await invalidateUsers(qc);
            toast.success("Hak akses disimpan");
          }}
        >
          <ul className="max-h-60 space-y-1 overflow-y-auto text-sm">
            {changed.map((m) => (
              <li key={m.key}><b>{m.label}</b>: {summarize(baseline[m.key])} → <b>{summarize(draft[m.key])}</b></li>
            ))}
          </ul>
        </FormDialog>
      )}
    </>
  );
}
