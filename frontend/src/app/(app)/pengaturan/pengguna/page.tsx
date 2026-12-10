"use client";

import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { useUsersList } from "@/lib/api/generated/endpoints/users/users";

interface UserRow { id: string; name: string; email: string; isActive: boolean; roles: { code: string; name: string }[] }
interface UserPage { data: UserRow[]; meta: { page: number; pageSize: number; total: number } }

/** Respons `/users` belum punya skema di OpenAPI (42/62 respons bertipe), jadi bentuknya dideklarasikan di sini. */
export default function UsersPage() {
  const [f, setF] = useQueryStates({ q: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1) });
  const q = useUsersList({ page: f.page, pageSize: 20, q: f.q || undefined });
  const body = q.data?.data as unknown as UserPage | undefined;
  const pages = body ? Math.max(1, Math.ceil(body.meta.total / body.meta.pageSize)) : 1;
  return (
    <>
      <PageHeader title="Pengguna" description="Akun, peran, dan status aktif. Perubahan peran mencabut sesi pengguna terkait." />
      <Input className="mb-4 max-w-sm" placeholder="Cari nama atau email" aria-label="Cari pengguna" value={f.q} onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : !body?.data.length ? (
        <EmptyState title="Tidak ada pengguna" />
      ) : (
        <>
          <ul className="divide-y rounded-lg border">
            {body.data.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{u.name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {u.roles.map((r) => <Badge key={r.code} variant="secondary">{r.name}</Badge>)}
                  {!u.isActive && <Badge variant="outline">Nonaktif</Badge>}
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{body.meta.total} pengguna · halaman {f.page} dari {pages}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={f.page <= 1} onClick={() => setF({ page: f.page - 1 })}>Sebelumnya</Button>
              <Button variant="outline" size="sm" disabled={f.page >= pages} onClick={() => setF({ page: f.page + 1 })}>Berikutnya</Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
