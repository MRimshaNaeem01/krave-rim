"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Card, CardBody } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { getData } from "@/services/api";
import type { Order } from "@/types/api";

export default function AdminOrders() {
  const [orderNumber, setOrderNumber] = useState("");
  const [status, setStatus] = useState("");
  const q = useQuery({
    queryKey: ["admin-orders", orderNumber, status],
    queryFn: () => getData<Order[]>("/admin/orders", { orderNumber: orderNumber || undefined, status: status || undefined, limit: 50 }),
  });
  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">Orders</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <Input placeholder="Order number" className="max-w-xs" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} />
        <select className="h-11 rounded-xl border border-line bg-surface px-3 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {["PENDING", "CONFIRMED", "PREPARING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "REJECTED"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="mt-4 grid gap-3">
        {(q.data?.data || []).map((o) => (
          <Link key={o._id} href={`/admin/orders/${o._id}`}>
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
      </div>
    </div>
  );
}
