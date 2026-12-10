"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardBody } from "@/components/ui/card";
import { formatPkr } from "@/lib/utils";
import { getData } from "@/services/api";
import type { RiderProfile } from "@/types/api";

export default function RiderEarnings() {
  const me = useQuery({ queryKey: ["rider-me"], queryFn: () => getData<RiderProfile>("/riders/me") });
  const p = me.data?.data;
  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">Earnings</h1>
      <p className="mt-1 text-sm text-ink-2">Per completed delivery, using admin-configured rider earning. No payouts in MVP.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Card>
          <CardBody>
            <p className="text-xs text-ink-2">Deliveries</p>
            <p className="text-xl font-semibold">{p?.totalDeliveries ?? 0}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs text-ink-2">Estimated total</p>
            <p className="text-xl font-semibold">{formatPkr(p?.totalEarnings)}</p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
