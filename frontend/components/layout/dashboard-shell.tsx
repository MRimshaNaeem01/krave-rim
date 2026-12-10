"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { AuthGuard } from "@/components/guard";
import { NotificationBell } from "@/components/layout/notification-bell";
import type { Role } from "@/types/api";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import { api } from "@/services/api";
import { Logo } from "@/components/brand/logo";

const accents: Record<string, string> = {
  Customer: "bg-cream",
  Restaurant: "bg-canvas",
  Rider: "bg-mint/40",
  Admin: "bg-canvas",
};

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
    router.push("/login");
  }

  const rider = title === "Rider";
  const notificationsHref =
    title === "Customer"
      ? "/account/notifications"
      : title === "Restaurant"
        ? "/restaurant/notifications"
        : title === "Rider"
          ? "/rider/notifications"
          : "/admin/notifications";

  return (
    <AuthGuard roles={roles}>
      <div className={cn("min-h-screen", accents[title] || "bg-canvas")}>
        <div className="flex min-h-screen">
          <aside className="hidden w-[240px] shrink-0 border-r border-line bg-surface md:flex md:flex-col">
            <Link href="/" className="block px-5 py-5">
              <Logo />
              <p className="mt-1 text-[11px] text-ink-3">{title} desk</p>
            </Link>
            <nav className="flex-1 px-3 py-2">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "mb-1 block rounded-[12px] px-3 py-2.5 text-sm text-ink-2 hover:bg-lilac-soft hover:text-plum",
                    pathname === item.href && "bg-lilac-soft font-medium text-plum",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <button onClick={logout} className="m-3 flex items-center gap-2 rounded-[12px] px-3 py-2.5 text-sm text-ink-2 hover:bg-cream">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </aside>
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur">
              <button className="rounded-[10px] p-2 md:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">
                <Menu className="h-5 w-5" />
              </button>
              <p className="font-display text-sm font-semibold md:hidden">{title}</p>
              <div className="ml-auto flex items-center gap-3 text-sm">
                <NotificationBell href={notificationsHref} className="rounded-[10px] p-2 hover:bg-cream [&>svg]:h-4 [&>svg]:w-4" />
                <span className="hidden text-ink-2 sm:inline">{user?.fullName}</span>
              </div>
            </header>
            {open && (
              <div className="fixed inset-0 z-50 md:hidden">
                <button className="absolute inset-0 bg-ink/40" aria-label="Close" onClick={() => setOpen(false)} />
                <div className="absolute inset-y-0 left-0 w-72 bg-surface p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="font-display font-semibold">{title}</p>
                    <button onClick={() => setOpen(false)} aria-label="Close">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  {nav.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-[12px] px-3 py-3 text-sm"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            <main className={cn("flex-1 px-4 py-6 md:px-8", rider && "pb-24")}>{children}</main>
            {rider && (
              <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
                {nav.slice(0, 3).map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex min-h-12 items-center justify-center text-xs",
                      pathname === item.href ? "font-semibold text-plum" : "text-ink-3",
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
