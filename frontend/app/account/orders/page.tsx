"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { formatPkr } from "@/lib/utils";
import { getData } from "@/services/api";
import type { Order } from "@/types/api";

export default function OrdersPage() {
  const orders = useQuery({ queryKey: ["my-orders-all"], queryFn: () => getData<Order[]>("/orders/my", { limit: 50 }) });
  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">My orders</h1>
      <div className="mt-4 grid gap-3">
        {(orders.data?.data || []).map((o) => (
          <Link key={o._id} href={`/account/orders/${o._id}`}>
            <Card>
              <CardBody className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{o.orderNumber}</p>
                  <p className="text-sm text-ink-2">
                    {o.restaurantSnapshot?.name} · {formatPkr(o.totalAmount)}
                  </p>
                </div>
                <StatusBadge status={o.orderStatus} />
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
