"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, Search, ShoppingBag, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/store/cart-store";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/restaurants", label: "Explore", icon: Search },
  { href: "/cart", label: "Cart", icon: ShoppingBag },
  { href: "/account/favourites", label: "Saved", icon: Heart },
  { href: "/account", label: "Account", icon: UserRound },
];

export function CustomerBottomNav() {
  const pathname = usePathname();
  const count = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/restaurant") ||
    pathname.startsWith("/rider") ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password"
  ) {
    return null;
  }
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/96 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Bottom navigation">
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link href={item.href} className={cn("flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium", active ? "text-plum" : "text-ink-3")}>
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {item.href === "/cart" && count > 0 && (
                    <span className="absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-coral px-1 text-[9px] font-bold text-white">
                      {count > 9 ? "9+" : count}
                    </span>
                  )}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
