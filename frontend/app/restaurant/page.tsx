"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Card, CardBody, StatCard } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { formatPkr } from "@/lib/utils";
import { getData } from "@/services/api";
import type { Order } from "@/types/api";

export default function RestaurantHome() {
  const stats = useQuery({
    queryKey: ["rest-stats"],
    queryFn: () =>
      getData<{
        totalOrders: number;
        pendingOrders: number;
        completedOrders: number;
        todayOrders: number;
        grossSales: number;
        netEarnings: number;
      }>("/orders/restaurant/stats"),
  });
  const orders = useQuery({
    queryKey: ["rest-orders"],
    queryFn: () => getData<Order[]>("/orders/restaurant", { limit: 8 }),
  });
  const s = stats.data?.data;
  return (
    <div>
      <PageHeader title="Kitchen overview" description="Live order counts and estimated earnings from delivered orders." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Today's orders" value={s?.todayOrders ?? "—"} />
        <StatCard label="Pending" value={s?.pendingOrders ?? "—"} />
        <StatCard label="Completed" value={s?.completedOrders ?? "—"} />
        <StatCard label="Est. net earnings" value={formatPkr(s?.netEarnings)} hint="Not a payout" />
      </div>
      <h2 className="mt-8 font-display font-semibold">Recent orders</h2>
      <div className="mt-3 grid gap-3">
        {(orders.data?.data || []).map((o) => (
          <Link key={o._id} href={`/restaurant/orders/${o._id}`}>
            <Card>
              <CardBody className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{o.orderNumber}</p>
                  <p className="text-xs text-ink-2">{new Date(o.createdAt).toLocaleString()}</p>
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
