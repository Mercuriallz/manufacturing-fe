"use client";

import Link from "next/link";
import { type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/app/states";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Stat({ label, value, hint, href, icon: Icon, tone }: {
  label: string; value: number | string; hint?: string; href: string; icon: LucideIcon; tone?: "danger" | "waiting";
}) {
  return (
    <Link href={href} className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <Card className="h-full transition-colors group-hover:bg-muted/50">
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription>{label}</CardDescription>
          <Icon className="size-4 text-muted-foreground" aria-hidden />
        </CardHeader>
        <CardContent>
          <p className={cn("text-3xl font-semibold tabular-nums",
            tone === "danger" && Number(value) > 0 && "text-red-700 dark:text-red-300",
            tone === "waiting" && Number(value) > 0 && "text-amber-700 dark:text-amber-300")}>{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </CardContent>
      </Card>
    </Link>
  );
}


/** Tautan ke halaman detail entitas dari `ref.type` (nama tabel). */
export const ENTITY_PATH: Record<string, string> = {
  tasks: "/tugas", agreements: "/perjanjian", products: "/produk", projects: "/proyek", clients: "/klien", bpom_notifications: "/bpom", purchase_orders: "/po",
};

export interface DashItem {
  id: string; title: string; detail?: string | null; clientName?: string | null; date?: string | null;
  ref: { type: string; id: string };
}

/** Daftar ringkas yang bisa diklik. Kosong → keterangan jelas, bukan area hampa. */
export function ItemList({ title, items, emptyText }: { title: string; items: DashItem[]; emptyText: string }) {
  return (
    <section aria-label={title} className="min-w-0">
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      {items.length === 0 ? <EmptyState title={emptyText} /> : (
        <ul className="divide-y rounded-lg border">
          {items.map((it) => (
            <li key={`${it.ref.type}-${it.id}`}>
              <Link href={`${ENTITY_PATH[it.ref.type] ?? "/"}/${it.ref.id}`} className="block p-3 hover:bg-muted/50">
                <p className="truncate text-sm font-medium">{it.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[it.clientName, it.detail, it.date ? formatDate(it.date) : null].filter(Boolean).join(" · ")}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Bagian BRD yang menunggu modulnya; ditampilkan agar tidak dikira nol. */
export function WaitingModules({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="text-sm">Menyusul bersama modulnya</CardTitle>
        <CardDescription>Belum ada angkanya karena modulnya belum dibangun (bukan berarti nol).</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {items.map((m) => <Badge key={m} variant="outline">{m}</Badge>)}
      </CardContent>
    </Card>
  );
}

