"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardBody, StatCard } from "@/components/ui/card";

import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { api, getData } from "@/services/api";
import type { Order, RiderProfile } from "@/types/api";

export default function RiderHome() {
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ["rider-me"], queryFn: () => getData<RiderProfile>("/riders/me") });
  const orders = useQuery({ queryKey: ["rider-orders"], queryFn: () => getData<Order[]>("/orders/rider") });
  const profile = me.data?.data;
  const list = orders.data?.data || [];
  const active = list.filter((o) => !["DELIVERED", "CANCELLED", "REJECTED"].includes(o.orderStatus));

  const toggle = useMutation({
    mutationFn: () => api.patch("/riders/me/availability", { isAvailable: !profile?.isAvailable }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["rider-me"] }),
  });

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title="Your deliveries" description="Large actions, live assignment data. No GPS in this MVP." />
        <Button className="min-h-12" variant={profile?.isAvailable ? "mint" : "outline"} onClick={() => toggle.mutate()}>
          {profile?.isAvailable ? "Available" : "Unavailable"}
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Assigned active" value={active.length} />
        <StatCard label="Total deliveries" value={profile?.totalDeliveries ?? 0} />
        <StatCard label="Est. earnings" value={`PKR ${profile?.totalEarnings ?? 0}`} />
      </div>
      <div className="mt-6 grid gap-3">
        {active.map((o) => (
          <Link key={o._id} href={`/rider/deliveries/${o._id}`}>
            <Card>
              <CardBody className="flex items-center justify-between">
                <span>{o.orderNumber}</span>
                <StatusBadge status={o.orderStatus} />
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
