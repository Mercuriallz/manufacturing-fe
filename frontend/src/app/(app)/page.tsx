"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageSkeleton } from "@/components/app/states";
import { DirectorDashboard } from "@/features/dashboard/director-dashboard";
import { CsDashboard, LegalDashboard, OpsDashboard } from "@/features/dashboard/role-dashboards";
import { useCanUnrestricted, useSession } from "@/lib/auth/session";

/**
 * Beranda per peran (BRD §25–28). Direktur = ringkasan seluruh perusahaan (boleh mengubah Dashboard tanpa batasan scope,
 * sama dengan syarat backend); CS, Legal, Ops punya dashboard sendiri. PIC Teknis dan Finance langsung ke Tugas.
 */
export default function Home() {
  const isDirector = useCanUnrestricted()("update", "Dashboard");
  const { hasRole } = useSession();
  const router = useRouter();
  const view = isDirector ? "dir" : hasRole("CS") ? "cs" : hasRole("LEGAL") ? "legal" : hasRole("OPS") ? "ops" : null;
  useEffect(() => {
    if (!view) router.replace("/tugas");
  }, [view, router]);
  if (view === "dir") return <DirectorDashboard />;
  if (view === "cs") return <CsDashboard />;
  if (view === "legal") return <LegalDashboard />;
  if (view === "ops") return <OpsDashboard />;
  return <PageSkeleton rows={2} />;
}
