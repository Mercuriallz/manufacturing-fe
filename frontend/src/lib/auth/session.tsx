"use client";

import { createMongoAbility, type MongoAbility } from "@casl/ability";
import { unpackRules } from "@casl/ability/extra";
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthMe } from "@/lib/api/generated/endpoints/auth/auth";
import { ApiError, setUnauthorizedHandler } from "@/lib/api/fetcher";
import type { MeDtoUser } from "@/lib/api/generated/model";

type AppAbility = MongoAbility<[string, string]>;

interface SessionValue {
  user: MeDtoUser;
  ability: AppAbility;
  hasRole: (...codes: string[]) => boolean;
  /** Modul yang tampil di menu peran ini (RBAC menu). */
  menuModules: string[];
}
const SessionContext = createContext<SessionValue | null>(null);

/**
 * `GET /me` diambil sekali; user dan aturan ability (`@casl/ability/extra` packRules) masuk ke context (FE spec §3).
 * Ability di sini hanya untuk kenyamanan UI (menyaring menu/tombol); keamanan tetap di backend.
 * 401 dari API mana pun mengarahkan ke /login?next=…
 */
export function SessionProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data, isPending, isError, error, refetch } = useAuthMe({ query: { staleTime: 5 * 60_000, retry: false } });

  useEffect(() => {
    setUnauthorizedHandler(() => router.replace(`/login?next=${encodeURIComponent(pathname)}`));
    return () => setUnauthorizedHandler(undefined);
  }, [router, pathname]);

  const me = data?.data;
  const value = useMemo<SessionValue | null>(() => {
    if (!me) return null;
    const ability = createMongoAbility<[string, string]>(
      unpackRules(me.abilities as never) as never,
    );
    return { user: me.user, ability, menuModules: me.menuModules, hasRole: (...codes) => codes.some((c) => me.user.roles.includes(c)) };
  }, [me]);

  if (isError && !(error instanceof ApiError && error.status === 401)) {
    return (
      <div className="space-y-3 p-6" role="alert">
        <p className="font-medium">Sesi tidak dapat dimuat.</p>
        <p className="text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Terjadi kesalahan jaringan."}
        </p>
        <button className="rounded-md border px-3 py-1.5 text-sm" onClick={() => refetch()}>
          Coba lagi
        </button>
      </div>
    );
  }
  if (isPending || !value) return <>{fallback}</>;
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession harus dipakai di dalam <SessionProvider>");
  return ctx;
}

/** `can('create', 'Client')` → boleh membuat klien (tingkat modul; kondisi baris diputuskan backend). */
export function useCan() {
  const { ability } = useSession();
  return (action: string, subject: string) => ability.can(action, subject);
}

/**
 * Izin TANPA batasan kondisi (scope `all`). `can()` biasa ikut meloloskan aturan bersyarat (mis. `assigned`) pada
 * pemeriksaan tingkat modul; untuk aksi administratif (kelola kalender/pengguna) pakai ini. Padanan `canUnrestricted` di backend.
 */
export function useCanUnrestricted() {
  const { ability } = useSession();
  return (action: string, subject: string) =>
    ability.rulesFor(action, subject).some((r) => !r.conditions && !r.inverted);
}

export function Can({ I, a, children }: { I: string; a: string; children: ReactNode }) {
  return useCan()(I, a) ? <>{children}</> : null;
}
