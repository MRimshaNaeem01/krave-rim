"use client";

import { useQuery } from "@tanstack/react-query";
import { StatCard } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { formatPkr } from "@/lib/utils";
import { getData } from "@/services/api";

type Overview = {
  totalCustomers: number;
  totalRestaurants: number;
  approvedRestaurants: number;
  pendingRestaurants: number;
  activeRiders: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  grossOrderValue: number;
  platformCommission: number;
  deliveryRevenue: number;
};

export default function AdminHome() {
  const q = useQuery({ queryKey: ["admin-overview"], queryFn: () => getData<Overview>("/admin/analytics/overview") });
  const d = q.data?.data;
  const tiles: [string, string | number, string?][] = [
    ["Gross order value", formatPkr(d?.grossOrderValue), "Not platform revenue"],
    ["Platform commission", formatPkr(d?.platformCommission)],
    ["Delivery revenue", formatPkr(d?.deliveryRevenue)],
    ["Orders", d?.totalOrders ?? "—"],
    ["In progress", d?.pendingOrders ?? "—"],
    ["Delivered", d?.completedOrders ?? "—"],
    ["Customers", d?.totalCustomers ?? "—"],
    ["Approved restaurants", d?.approvedRestaurants ?? "—"],
    ["Pending approval", d?.pendingRestaurants ?? "—"],
    ["Active riders", d?.activeRiders ?? "—"],
    ["Cancelled / rejected", d?.cancelledOrders ?? "—"],
    ["All restaurants", d?.totalRestaurants ?? "—"],
  ];
  return (
    <div>
      <PageHeader
        title="Platform overview"
        description="Live MongoDB counts. Commission is not the same as gross order value."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map(([l, v, h]) => (
          <StatCard key={l} label={l} value={v} hint={h} />
        ))}
      </div>
      {d && (
        <div className="mt-8 rounded-[16px] border border-line bg-surface p-5">
          <p className="text-sm font-semibold">Order mix</p>
          <p className="mt-1 text-xs text-ink-3">Share of delivered vs in-progress vs cancelled, from live counts.</p>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-line">
            <span className="bg-ok" style={{ width: `${pct(d.completedOrders, d.totalOrders)}%` }} />
            <span className="bg-warn" style={{ width: `${pct(d.pendingOrders, d.totalOrders)}%` }} />
            <span className="bg-danger" style={{ width: `${pct(d.cancelledOrders, d.totalOrders)}%` }} />
          </div>
          <ul className="mt-3 flex flex-wrap gap-4 text-xs text-ink-2">
            <li>Delivered {d.completedOrders}</li>
            <li>In progress {d.pendingOrders}</li>
            <li>Cancelled / rejected {d.cancelledOrders}</li>
          </ul>
        </div>
      )}
    </div>
  );
}

function pct(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}
