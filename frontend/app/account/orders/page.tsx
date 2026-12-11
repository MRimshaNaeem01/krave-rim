"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { SmartReorderButton } from "@/components/ai/smart-reorder-button";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/skeleton";
import { formatPkr } from "@/lib/utils";
import { getData } from "@/services/api";
import type { Order } from "@/types/api";

export default function OrdersPage() {
  const orders = useQuery({
    queryKey: ["my-orders-all"],
    queryFn: () => getData<Order[]>("/orders/my", { limit: 50 }),
  });
  const list = orders.data?.data || [];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-[26px] font-semibold">My orders</h1>
          <p className="text-sm text-ink-2">Reorder an old favourite in a tap. Availability and prices are checked live.</p>
        </div>
        <Link href="/kravemate" className="text-sm font-semibold text-plum">
          Ask KraveMate
        </Link>
      </div>

      {orders.isError && (
        <div className="mt-4">
          <ErrorState message="Could not load your orders." onRetry={() => orders.refetch()} />
        </div>
      )}

      {orders.isLoading ? (
        <div className="mt-4 grid gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : !orders.isError && !list.length ? (
        <div className="mt-4">
          <EmptyState
            title="No orders yet"
            description="Once you place an order it will appear here with a smart reorder option."
            action={
              <Link href="/restaurants">
                <span className="inline-flex h-11 items-center rounded-full bg-night px-5 text-sm font-semibold text-white">
                  Browse kitchens
                </span>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-3">
          {list.map((order) => (
            <Card key={order._id}>
              <CardBody className="flex flex-wrap items-center justify-between gap-3">
                <Link href={`/account/orders/${order._id}`} className="min-w-0 flex-1">
                  <p className="font-medium">{order.orderNumber}</p>
                  <p className="text-sm text-ink-2">
                    {order.restaurantSnapshot?.name} · {formatPkr(order.totalAmount)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-3">
                    {new Date(order.createdAt).toLocaleDateString("en-PK", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={order.orderStatus} />
                  <SmartReorderButton orderId={order._id} label="Reorder" />
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
