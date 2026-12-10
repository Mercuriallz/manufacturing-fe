"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useUsersCreate, useUsersSetRoles, useUsersUpdate } from "@/lib/api/generated/endpoints/users/users";
import type { CreateUserDtoRoleCodesItem } from "@/lib/api/generated/model";
import { useCanUnrestricted, useSession } from "@/lib/auth/session";
import { invalidateUsers } from "@/lib/query-keys";

export interface UserRow {
  id: string;
  name: string;
  email: string;
  phoneWa: string | null;
  isActive: boolean;
  roles: { code: string; name: string }[];
}

export const ROLE_LABEL: Record<CreateUserDtoRoleCodesItem, string> = {
  DIR: "Direktur",
  CS: "Customer Service",
  LEGAL: "Legal",
  OPS: "Manager Operasional",
  PIC_TEKNIS: "PIC Teknis",
  FINANCE: "Finance",
};
const ALL_ROLES = Object.keys(ROLE_LABEL) as CreateUserDtoRoleCodesItem[];

/**
 * Tambah (user === undefined) atau ubah pengguna. Backend yang memutuskan: Manager Ops hanya boleh mengelola PIC Teknis,
 * Direktur terakhir tidak boleh dinonaktifkan/diturunkan, dan mengubah peran mencabut sesi pengguna itu.
 * Di UI, pilihan peran untuk yang tidak berhak mengubah peran bebas dibatasi ke PIC Teknis (kenyamanan saja).
 */
export function UserDialog({ user, onClose }: { user?: UserRow; onClose: () => void }) {
  const qc = useQueryClient();
  const { user: me } = useSession();
  const full = useCanUnrestricted();
  const roleOptions = full("update", "UserRole") ? ALL_ROLES : (["PIC_TEKNIS"] as CreateUserDtoRoleCodesItem[]);
  const create = useUsersCreate();
  const update = useUsersUpdate();
  const setRoles = useUsersSetRoles();
  const [roles, setRolesState] = useState<string[]>(user?.roles.map((r) => r.code) ?? (roleOptions.length === 1 ? roleOptions : []));
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [error, setError] = useState<unknown>(null);
  const busy = create.isPending || update.isPending || setRoles.isPending;

  const toggle = (code: string, on: boolean) => setRolesState((cur) => (on ? [...new Set([...cur, code])] : cur.filter((c) => c !== code)));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name")).trim();
    const phone = String(fd.get("phoneWa") ?? "").trim();
    setError(null);
    try {
      if (!user) {
        await create.mutateAsync({
          data: {
            name, email: String(fd.get("email")).trim(), phoneWa: phone || undefined,
            roleCodes: roles as CreateUserDtoRoleCodesItem[], password: String(fd.get("password")),
          },
        });
        toast.success("Pengguna dibuat");
      } else {
        const patch: { name?: string; phoneWa?: string | null; isActive?: boolean } = {};
        if (name !== user.name) patch.name = name;
        if (phone !== (user.phoneWa ?? "")) patch.phoneWa = phone || null;
        if (isActive !== user.isActive) patch.isActive = isActive;
        if (Object.keys(patch).length) await update.mutateAsync({ id: user.id, data: patch });
        const before = user.roles.map((r) => r.code).sort().join();
        if ([...roles].sort().join() !== before)
          await setRoles.mutateAsync({ id: user.id, data: { roleCodes: roles as CreateUserDtoRoleCodesItem[] } });
        toast.success("Perubahan disimpan");
      }
      await invalidateUsers(qc);
      onClose();
    } catch (err) {
      setError(err);
      await invalidateUsers(qc); // sebagian perubahan mungkin sudah tersimpan
    }
  }

  const self = user?.id === me.id;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{user ? `Ubah ${user.name}` : "Pengguna baru"}</DialogTitle>
            <DialogDescription>
              {user ? "Mengubah peran atau menonaktifkan akun akan mengeluarkan pengguna dari semua sesi." : "Kata sandi minimal 10 karakter, mengandung huruf dan angka."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5"><Label htmlFor="u-name">Nama *</Label><Input id="u-name" name="name" required maxLength={200} defaultValue={user?.name} /></div>
          {!user && (
            <>
              <div className="space-y-1.5"><Label htmlFor="u-email">Email *</Label><Input id="u-email" name="email" type="email" required autoComplete="off" /></div>
              <div className="space-y-1.5"><Label htmlFor="u-pw">Kata sandi awal *</Label><Input id="u-pw" name="password" type="password" required minLength={10} autoComplete="new-password" /></div>
            </>
          )}
          <div className="space-y-1.5"><Label htmlFor="u-wa">WhatsApp</Label><Input id="u-wa" name="phoneWa" inputMode="tel" maxLength={30} defaultValue={user?.phoneWa ?? ""} /></div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Peran *</legend>
            {roleOptions.map((code) => (
              <label key={code} className="flex items-center gap-2 text-sm">
                <Checkbox checked={roles.includes(code)} onCheckedChange={(v) => toggle(code, v === true)} disabled={self} />
                {ROLE_LABEL[code]}
              </label>
            ))}
            {self && <p className="text-xs text-muted-foreground">Anda tidak dapat mengubah peran akun sendiri.</p>}
          </fieldset>
          {user && (
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={isActive} onCheckedChange={setIsActive} disabled={self} /> Akun aktif
            </label>
          )}
          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={busy || roles.length === 0}>{busy ? "Menyimpan…" : "Simpan"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
