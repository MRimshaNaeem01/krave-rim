"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, MapPin, Menu, Search, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";
import { CITY } from "@/constants/brand";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";
import { NotificationBell } from "@/components/layout/notification-bell";
import { api } from "@/services/api";
import { cn } from "@/lib/utils";

const links = [
  { href: "/restaurants", label: "Eat" },
  { href: "/kravemate", label: "KraveMate" },
  { href: "/search", label: "Deals" },
  { href: "/about", label: "Our story" },
  { href: "/help", label: "Help" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const count = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch {
      /* still clear */
    }
    clear();
    router.push("/");
  }

  const dash =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "RESTAURANT"
        ? "/restaurant"
        : user?.role === "RIDER"
          ? "/rider"
          : "/account";

  return (
    <header className="sticky top-0 z-40">
      <div className="bg-night text-white">
        <div className="container-kr flex h-9 items-center justify-between text-[11px] sm:text-xs">
          <span className="inline-flex items-center gap-1.5 text-white/80">
            <MapPin className="h-3.5 w-3.5 text-coral" />
            Delivering tonight in <strong className="ml-1 text-white">{CITY}</strong>
          </span>
          <span className="hidden text-white/70 sm:inline">Cash on delivery · One kitchen per order</span>
        </div>
      </div>
      <div className="border-b border-line bg-surface/95 backdrop-blur">
        <div className="container-kr flex h-16 items-center gap-3 sm:h-[72px]">
          <Link href="/" aria-label="KraveRim home">
            <Logo />
          </Link>
          <button
            type="button"
            className="hidden items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium md:inline-flex"
            aria-label="Delivery location"
          >
            <MapPin className="h-3.5 w-3.5 text-coral" />
            {CITY}
            <ChevronDown className="h-3.5 w-3.5 text-ink-3" />
          </button>
          <nav className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm text-ink-2 hover:bg-peach hover:text-night",
                  pathname.startsWith(l.href) && "bg-peach font-semibold text-night",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <form
            className="ml-auto hidden max-w-md flex-1 items-center gap-2 rounded-full bg-cream px-3 ring-1 ring-line lg:flex"
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
            }}
          >
            <Search className="h-4 w-4 text-ink-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Biryani, BBQ, burger…"
              className="h-10 w-full bg-transparent text-sm outline-none"
              aria-label="Search"
            />
          </form>
          <div className="ml-auto flex items-center gap-1">
            {user && <NotificationBell href="/account/notifications" />}
            <Link href="/cart" className="relative rounded-full p-2 hover:bg-peach" aria-label="Cart">
              <ShoppingBag className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </Link>
          </div>
          {user ? (
            <div className="hidden items-center gap-2 md:flex">
              <Link href={dash} className="text-sm font-semibold">
                {user.fullName.split(" ")[0]}
              </Link>
              <Button variant="ghost" size="sm" onClick={logout}>
                Logout
              </Button>
            </div>
          ) : (
            <div className="hidden gap-2 md:flex">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" variant="coral">
                  Join
                </Button>
              </Link>
            </div>
          )}
          <button className="rounded-full p-2 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Open menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <div className="border-t border-line bg-surface px-4 py-4 lg:hidden">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="block py-2.5 text-sm font-medium" onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link href={dash} className="block py-2.5 text-sm" onClick={() => setOpen(false)}>
                  Dashboard
                </Link>
                <button className="py-2.5 text-sm text-coral" onClick={logout}>
                  Logout
                </button>
              </>
            ) : (
              <Link href="/login" className="block py-2.5 text-sm" onClick={() => setOpen(false)}>
                Login
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
