"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageSkeleton } from "@/components/app/states";
import { DirectorDashboard } from "@/features/dashboard/director-dashboard";
import { useCanUnrestricted } from "@/lib/auth/session";

/**
 * Beranda. Dashboard Direktur sudah ada; dashboard peran lain menyusul (BRD §26–28), sementara mereka diarahkan ke Tugas.
 * Syaratnya sama dengan backend: boleh mengubah Dashboard tanpa batasan scope.
 */
export default function Home() {
  const isDirector = useCanUnrestricted()("update", "Dashboard");
  const router = useRouter();
  useEffect(() => {
    if (!isDirector) router.replace("/tugas");
  }, [isDirector, router]);
  return isDirector ? <DirectorDashboard /> : <PageSkeleton rows={2} />;
}
