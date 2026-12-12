"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuthLogout } from "@/lib/api/generated/endpoints/auth/auth";
import { useSession } from "@/lib/auth/session";
import { NotificationBell } from "@/features/deadlines/notification-bell";
import { NAV } from "./nav";

const ROLE_LABEL: Record<string, string> = {
  DIR: "Direktur", CS: "Customer Service", LEGAL: "Legal", OPS: "Manager Operasional", PIC_TEKNIS: "PIC Teknis", FINANCE: "Finance",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const { user, ability, hasRole } = useSession();
  const logout = useAuthLogout();

  // Menu disaring ability. Item ber-`gate: "manage"` (mis. Hari Libur, yang terbaca semua orang sebagai referensi)
  // hanya tampil untuk yang boleh mengubah tanpa batasan scope.
  const full = (a: string, s: string) => ability.rulesFor(a, s).some((r) => !r.conditions && !r.inverted);
  const ACTIONS = ["create", "update", "approve", "verify", "submit", "delegate"];
  const canAct = (subject: string) => ACTIONS.some((a) => ability.can(a, subject));
  const visible = NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => !(i.hideForRoles && hasRole(...i.hideForRoles)) && ((i.roles && hasRole(...i.roles)) || (i.gate === "manage" ? full("update", i.subject) : ability.can("read", i.subject) && (!i.needsAction || hasRole("DIR") || canAct(i.subject))))),
  })).filter((g) => g.items.length);

  async function onLogout() {
    await logout.mutateAsync().catch(() => undefined);
    qc.clear();
    router.replace("/login");
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="px-4 py-3 font-semibold">Monitoring Maklon</SidebarHeader>
        <SidebarContent>
          {visible.map((g) => (
            <SidebarGroup key={g.label}>
              <SidebarGroupLabel>{g.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {g.items.map((i) => (
                    <SidebarMenuItem key={i.href}>
                      <SidebarMenuButton
                        isActive={pathname === i.href || pathname.startsWith(`${i.href}/`)}
                        render={<Link href={i.href} />}
                      >
                        <i.icon />
                        <span>{i.href === "/tugas" && full("read", "Task") ? "Semua Tugas" : i.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter className="gap-2 p-3">
          <div className="text-sm">
            <p className="font-medium leading-tight">{user.name}</p>
            <p className="text-xs text-muted-foreground">{user.roles.map((r) => ROLE_LABEL[r] ?? r).join(", ")}</p>
          </div>
          <Button variant="outline" size="sm" onClick={onLogout} disabled={logout.isPending}>
            <LogOut /> Keluar
          </Button>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-12 items-center gap-2 border-b px-4">
          <SidebarTrigger className="max-md:size-10" />
          <Separator orientation="vertical" className="h-5" />
          <span className="text-sm text-muted-foreground">Monitoring Maklon</span>
          <div className="ml-auto"><NotificationBell /></div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
