"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardBody } from "@/components/ui/card";
import { formatPkr } from "@/lib/utils";
import { getData } from "@/services/api";

export default function Earnings() {
  const stats = useQuery({
    queryKey: ["rest-stats"],
    queryFn: () =>
      getData<{ grossSales: number; netEarnings: number; commissionPaid: number; completedOrders: number }>(
        "/orders/restaurant/stats",
      ),
  });
  const s = stats.data?.data;
  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">Earnings</h1>
      <p className="mt-1 text-sm text-ink-2">Estimates from delivered orders. No payouts in the MVP.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Card>
          <CardBody>
            <p className="text-xs text-ink-2">Gross food sales</p>
            <p className="text-xl font-semibold">{formatPkr(s?.grossSales)}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs text-ink-2">Commission</p>
            <p className="text-xl font-semibold">{formatPkr(s?.commissionPaid)}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs text-ink-2">Net (estimate)</p>
            <p className="text-xl font-semibold">{formatPkr(s?.netEarnings)}</p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
