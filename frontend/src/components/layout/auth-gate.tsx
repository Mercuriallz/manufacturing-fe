"use client";

import { SessionProvider } from "@/lib/auth/session";
import { Skeleton } from "@/components/ui/skeleton";

export function AuthGate({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider
      fallback={
        <div className="space-y-3 p-6" aria-busy="true" aria-label="Memuat sesi">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      {children}
    </SessionProvider>
  );
}
