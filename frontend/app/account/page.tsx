"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ChevronRight, Heart, MapPin, Package, Star, UserRound } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPkr } from "@/lib/utils";
import { getData } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { Order } from "@/types/api";

const shortcuts = [
  { href: "/account/profile", label: "Profile", desc: "Your details & password", icon: UserRound },
  { href: "/account/orders", label: "Orders", desc: "Track and reorder", icon: Package },
  { href: "/account/addresses", label: "Addresses", desc: "Delivery locations", icon: MapPin },
  { href: "/account/favourites", label: "Favourites", desc: "Saved kitchens", icon: Heart },
  { href: "/account/reviews", label: "My reviews", desc: "Ratings you’ve shared", icon: Star },
];

export default function AccountHome() {
  const user = useAuthStore((s) => s.user);
  const orders = useQuery({
    queryKey: ["my-orders"],
    queryFn: () => getData<Order[]>("/orders/my", { limit: 5 }),
  });
  const name = user?.fullName?.split(" ")[0] || "there";

  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-coral">My account</p>
      <h1 className="font-display text-[28px] font-semibold">Hi, {name}</h1>
      <p className="mt-1 text-sm text-ink-2">Manage your orders, addresses, and account details.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shortcuts.map((s) => (
          <Link key={s.href} href={s.href} className="group rounded-[16px] border border-line bg-canvas/60 p-4 transition hover:border-brand/20 hover:bg-lilac-soft/30">
            <div className="flex items-start justify-between gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-[12px] bg-white text-plum ring-1 ring-line">
                <s.icon className="h-5 w-5" />
              </div>
              <ChevronRight className="h-4 w-4 text-ink-3 transition group-hover:text-brand" />
            </div>
            <p className="mt-3 font-semibold text-ink">{s.label}</p>
            <p className="mt-0.5 text-[13px] text-ink-2">{s.desc}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">Recent orders</h2>
          <Link href="/account/orders" className="text-sm font-semibold text-brand hover:text-plum">View all</Link>
        </div>
        <div className="mt-4 grid gap-3">
          {orders.isLoading && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
          {(orders.data?.data || []).map((o) => (
            <Link key={o._id} href={`/account/orders/${o._id}`}>
              <Card className="transition hover:border-brand/20">
                <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-ink">{o.orderNumber}</p>
                      <StatusBadge status={o.orderStatus} />
                    </div>
                    <p className="mt-1 truncate text-sm text-ink-2">{o.restaurantSnapshot?.name || "Restaurant"}</p>
                  </div>
                  <p className="text-sm font-semibold tabular text-ink">{formatPkr(o.totalAmount)}</p>
                </CardBody>
              </Card>
            </Link>
          ))}
          {!orders.isLoading && !orders.data?.data?.length && (
            <div className="rounded-[16px] border border-dashed border-line bg-canvas/50 p-6 text-sm text-ink-2">
              No orders yet. When you place an order, it will show up here.
              <Link href="/restaurants" className="ml-1 font-semibold text-brand">Browse restaurants</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
