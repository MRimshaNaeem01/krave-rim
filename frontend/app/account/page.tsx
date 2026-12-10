"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { getData } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { Order } from "@/types/api";

export default function AccountHome() {
  const user = useAuthStore((s) => s.user);
  const orders = useQuery({
    queryKey: ["my-orders"],
    queryFn: () => getData<Order[]>("/orders/my", { limit: 5 }),
  });
  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">Hi, {user?.fullName.split(" ")[0]}</h1>
      <p className="mt-1 text-sm text-ink-2">Your recent orders and account shortcuts.</p>
      <div className="mt-6 grid gap-3">
        {(orders.data?.data || []).map((o) => (
          <Link key={o._id} href={`/account/orders/${o._id}`}>
            <Card>
              <CardBody className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{o.orderNumber}</p>
                  <p className="text-sm text-ink-2">{o.restaurantSnapshot?.name}</p>
                </div>
                <StatusBadge status={o.orderStatus} />
              </CardBody>
            </Card>
          </Link>
        ))}
        {!orders.data?.data?.length && <p className="text-sm text-ink-2">No orders yet.</p>}
      </div>
    </div>
  );
}
