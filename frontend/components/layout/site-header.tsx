"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  HelpCircle,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Star,
  UserRound,
  X,
} from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";
import { CITY } from "@/constants/brand";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { NotificationBell } from "@/components/layout/notification-bell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/services/api";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/api";

const links = [
  { href: "/restaurants", label: "Restaurants" },
  { href: "/kravemate", label: "KraveMate" },
  { href: "/about", label: "Our story" },
  { href: "/help", label: "Help" },
];

function dashFor(role?: Role) {
  if (role === "ADMIN") return "/admin";
  if (role === "RESTAURANT") return "/restaurant";
  if (role === "RIDER") return "/rider";
  return "/account";
}

function notifFor(role?: Role) {
  if (role === "ADMIN") return "/admin/notifications";
  if (role === "RESTAURANT") return "/restaurant/notifications";
  if (role === "RIDER") return "/rider/notifications";
  return "/account/notifications";
}

type MenuItem = { href?: string; label: string; icon: React.ComponentType<{ className?: string }>; action?: "logout"; danger?: boolean };

function menuItems(role?: Role): MenuItem[] {
  if (role === "ADMIN") {
    return [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { label: "Log out", icon: LogOut, action: "logout", danger: true },
    ];
  }
  if (role === "RESTAURANT") {
    return [
      { href: "/restaurant", label: "Dashboard", icon: LayoutDashboard },
      { href: "/restaurant/profile", label: "Restaurant profile", icon: UserRound },
      { href: "/restaurant/orders", label: "Orders", icon: Package },
      { href: "/restaurant/menu", label: "Menu management", icon: Settings },
      { label: "Log out", icon: LogOut, action: "logout", danger: true },
    ];
  }
  if (role === "RIDER") {
    return [
      { href: "/rider", label: "Dashboard", icon: LayoutDashboard },
      { href: "/rider/deliveries", label: "My deliveries", icon: Package },
      { href: "/rider/earnings", label: "Earnings", icon: Star },
      { href: "/rider/notifications", label: "Notifications", icon: Settings },
      { label: "Log out", icon: LogOut, action: "logout", danger: true },
    ];
  }
  // customer
  return [
    { href: "/account/profile", label: "My profile", icon: UserRound },
    { href: "/account/orders", label: "My orders", icon: Package },
    { href: "/account/reviews", label: "My reviews", icon: Star },
    { href: "/account/addresses", label: "Saved addresses", icon: MapPin },
    { href: "/account/favourites", label: "Favourites", icon: Heart },
    { href: "/account/help", label: "Help & support", icon: HelpCircle },
    { label: "Log out", icon: LogOut, action: "logout", danger: true },
  ];
}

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
    setOpen(false);
    toast.success("You have been logged out.");
    router.push("/");
  }

  const items = menuItems(user?.role);
  const showCart = !user || user.role === "CUSTOMER";

  return (
    <header className="sticky top-0 z-40">
      <div className="bg-night text-white">
        <div className="container-kr flex h-9 items-center justify-between text-[11px] sm:text-xs">
          <span className="inline-flex items-center gap-1.5 text-white/80">
            <MapPin className="h-3.5 w-3.5 text-coral" />
            Delivering in <strong className="ml-1 text-white">{CITY}</strong>
          </span>
          <span className="hidden text-white/65 sm:inline">Cash on delivery · One kitchen per order</span>
        </div>
      </div>
      <div className="border-b border-line bg-surface/96 backdrop-blur">
        <div className="container-kr flex h-16 items-center gap-3 sm:h-[72px]">
          <Link href="/" aria-label="KraveRim home" className="shrink-0">
            <Logo />
          </Link>
          <button
            type="button"
            className="hidden items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-2 md:inline-flex"
            aria-label={`Delivery location: ${CITY}`}
          >
            <MapPin className="h-3.5 w-3.5 text-coral" />
            {CITY}
            <ChevronDown className="h-3.5 w-3.5 text-ink-3" />
          </button>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {links.map((l) => {
              const active = pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href));
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "rounded-full px-3.5 py-2 text-[14px] text-ink-2 transition hover:bg-lilac-soft hover:text-plum",
                    active && "bg-lilac-soft font-semibold text-plum",
                  )}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
          <form
            className="ml-auto hidden max-w-sm flex-1 items-center gap-2 rounded-full bg-canvas px-3 ring-1 ring-line focus-within:ring-brand/30 lg:flex"
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
              else router.push("/restaurants");
            }}
          >
            <Search className="h-4 w-4 text-ink-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search food or restaurants"
              className="h-10 w-full bg-transparent text-sm outline-none"
              aria-label="Search"
            />
          </form>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            {user && <NotificationBell href={notifFor(user.role)} />}
            {showCart && (
              <Link href="/cart" className="relative rounded-full p-2 hover:bg-lilac-soft" aria-label={`Cart, ${count} items`}>
                <ShoppingBag className="h-5 w-5" />
                {count > 0 && (
                  <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-coral px-1 text-[10px] font-bold text-white">
                    {count > 9 ? "9+" : count}
                  </span>
                )}
              </Link>
            )}
          </div>

          {user ? (
            <div className="hidden md:block">
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 transition hover:bg-lilac-soft/50" aria-label="Open account menu">
                  <Avatar name={user.fullName} src={user.profileImage} size="sm" />
                  <span className="max-w-[100px] truncate text-sm font-medium text-ink">{user.fullName.split(" ")[0]}</span>
                  <ChevronDown className="h-4 w-4 text-ink-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56">
                  <DropdownMenuLabel>
                    <span className="block truncate text-[13px] font-semibold normal-case tracking-normal text-ink">{user.fullName}</span>
                    <span className="block truncate font-normal normal-case tracking-normal text-ink-3">{user.email}</span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {items.filter((i) => i.action !== "logout").map((item) => (
                    <DropdownMenuItem key={item.label} href={item.href}>
                      <item.icon className="h-4 w-4 text-ink-3" />
                      {item.label}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem danger onClick={logout}>
                    <LogOut className="h-4 w-4" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link href="/login">
                <Button variant="ghost" size="sm">Log in</Button>
              </Link>
              <Link href="/register">
                <Button size="sm" variant="coral">Sign up</Button>
              </Link>
            </div>
          )}

          <button className="rounded-full p-2 hover:bg-lilac-soft lg:hidden" onClick={() => setOpen((v) => !v)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="border-t border-line bg-surface px-4 py-3 lg:hidden">
            <form
              className="mb-3 flex items-center gap-2 rounded-full bg-canvas px-3 ring-1 ring-line"
              onSubmit={(e) => {
                e.preventDefault();
                setOpen(false);
                if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
                else router.push("/restaurants");
              }}
            >
              <Search className="h-4 w-4 text-ink-3" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search food or restaurants" className="h-10 w-full bg-transparent text-sm outline-none" aria-label="Search" />
            </form>
            <nav className="grid gap-0.5" aria-label="Mobile">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="rounded-[10px] px-3 py-2.5 text-sm font-medium text-ink hover:bg-lilac-soft" onClick={() => setOpen(false)}>
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="mt-3 border-t border-line pt-3">
              {user ? (
                <div className="grid gap-0.5">
                  <div className="flex items-center gap-3 px-3 py-2">
                    <Avatar name={user.fullName} src={user.profileImage} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{user.fullName}</p>
                      <p className="truncate text-xs text-ink-3">{user.email}</p>
                    </div>
                  </div>
                  <Link href={dashFor(user.role)} className="rounded-[10px] px-3 py-2.5 text-sm font-medium text-plum" onClick={() => setOpen(false)}>Go to dashboard</Link>
                  <button className="rounded-[10px] px-3 py-2.5 text-left text-sm font-medium text-danger hover:bg-[#FDECEC]" onClick={logout}>Log out</button>
                </div>
              ) : (
                <div className="flex gap-2 px-1">
                  <Link href="/login" className="flex-1" onClick={() => setOpen(false)}><Button variant="outline" className="w-full">Log in</Button></Link>
                  <Link href="/register" className="flex-1" onClick={() => setOpen(false)}><Button variant="coral" className="w-full">Sign up</Button></Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
