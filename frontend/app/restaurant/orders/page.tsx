"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { getData } from "@/services/api";
import type { Order } from "@/types/api";

export default function RestOrders() {
  const q = useQuery({ queryKey: ["rest-orders-all"], queryFn: () => getData<Order[]>("/orders/restaurant", { limit: 50 }) });
  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">Orders</h1>
      <div className="mt-4 grid gap-3">
        {(q.data?.data || []).map((o) => (
          <Link key={o._id} href={`/restaurant/orders/${o._id}`}>
            <Card>
              <CardBody className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{o.orderNumber}</p>
                  <p className="text-sm text-ink-2">{new Date(o.createdAt).toLocaleString()}</p>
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
