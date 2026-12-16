"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { AuthGuard } from "@/components/guard";
import { NotificationBell } from "@/components/layout/notification-bell";
import type { Role } from "@/types/api";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import { api } from "@/services/api";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";

const accents: Record<string, string> = {
  "My account": "bg-cream",
  Restaurant: "bg-canvas",
  Rider: "bg-mint/20",
  Admin: "bg-canvas",
};

function notifFor(role?: Role) {
  if (role === "ADMIN") return "/admin/notifications";
  if (role === "RESTAURANT") return "/restaurant/notifications";
  if (role === "RIDER") return "/rider/notifications";
  return "/account/notifications";
}

export function DashboardShell({
  roles,
  nav,
  title,
  children,
}: {
  roles: Role[];
  title: string;
  nav: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const [open, setOpen] = useState(false);

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch {
      /* ignore */
    }
    clear();
    toast.success("You have been logged out.");
    router.push("/login");
  }

  const rider = title === "Rider";
  const notifHref = notifFor(user?.role);
  const active = nav.find((n) => (n.href === pathname ? true : n.href !== nav[0]?.href && pathname.startsWith(n.href))) || nav[0];

  return (
    <AuthGuard roles={roles}>
      <div className={cn("min-h-screen", accents[title] || "bg-canvas")}>
        <div className="container-kr flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <button className="rounded-full p-2 hover:bg-surface lg:hidden" onClick={() => setOpen((v) => !v)} aria-label={open ? "Close menu" : "Open menu"}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Logo />
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell href={notifHref} />
            <div className="hidden items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 sm:flex">
              <Avatar name={user?.fullName} src={user?.profileImage} size="sm" />
              <span className="max-w-[140px] truncate text-sm font-medium">{user?.fullName}</span>
            </div>
            <button onClick={logout} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-sm font-medium text-ink-2 hover:bg-lilac-soft hover:text-ink">
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>

        <div className="mx-auto flex max-w-[1200px] gap-6 px-4 pb-12">
          <aside className={cn("w-60 shrink-0 lg:block", open ? "fixed inset-x-4 top-[72px] z-30 rounded-[20px] border border-line bg-surface p-3 shadow-[var(--shadow-lg)]" : "hidden")}>
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-3">{title}</p>
            <nav className="grid gap-1" aria-label={`${title} navigation`}>
              {nav.map((item) => {
                const activeItem = item.href === nav[0].href ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-[12px] px-3 py-2.5 text-sm transition",
                      activeItem ? "bg-plum font-semibold text-white shadow-[0_8px_18px_rgba(86,52,92,0.18)]" : "text-ink-2 hover:bg-surface hover:text-ink",
                    )}
                  >
                    <span>{item.label}</span>
                    {activeItem && <ChevronRight className="h-4 w-4 opacity-80" />}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-4 border-t border-line px-3 pt-4 sm:hidden">
              <p className="truncate text-sm font-medium">{user?.fullName}</p>
              <p className="truncate text-xs text-ink-3">{user?.email}</p>
            </div>
          </aside>

          <main className={cn("min-w-0 flex-1", rider && "max-w-2xl")}>
            {active && (
              <div className="mb-4 flex items-center gap-2 text-xs text-ink-3">
                <span>{title}</span>
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="font-medium text-ink-2">{active.label}</span>
              </div>
            )}
            <div className={cn("rounded-[24px] border border-line bg-surface p-4 shadow-[var(--shadow)] sm:p-6", rider && "p-4 sm:p-5")}>
              {children}
            </div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
