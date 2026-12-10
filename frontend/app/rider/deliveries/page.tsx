"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { getData } from "@/services/api";
import type { Order } from "@/types/api";

export default function RiderDeliveries() {
  const q = useQuery({ queryKey: ["rider-orders"], queryFn: () => getData<Order[]>("/orders/rider") });
  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">All assigned</h1>
      <div className="mt-4 grid gap-3">
        {(q.data?.data || []).map((o) => (
          <Link key={o._id} href={`/rider/deliveries/${o._id}`}>
            <Card>
              <CardBody className="flex items-center justify-between">
                <div>
                  <p>{o.orderNumber}</p>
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
