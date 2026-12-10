"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { OrderTimeline } from "@/components/order-timeline";
import { Button } from "@/components/ui/button";
import { formatPkr, idOf } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Order, RiderProfile, User } from "@/types/api";

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [riderUserId, setRiderUserId] = useState("");
  const orderQ = useQuery({ queryKey: ["order", id], queryFn: () => getData<Order>(`/orders/${id}`) });
  const riders = useQuery({ queryKey: ["admin-riders"], queryFn: () => getData<RiderProfile[]>("/admin/riders") });
  const order = orderQ.data?.data;
  const assign = useMutation({
    mutationFn: () => api.patch(`/admin/orders/${id}/assign-rider`, { riderId: riderUserId }),
    onSuccess: () => {
      toast.success("Rider assigned");
      qc.invalidateQueries({ queryKey: ["order", id] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  if (!order) return null;
  return (
    <div className="grid gap-4">
      <h1 className="font-display text-[26px] font-semibold">{order.orderNumber}</h1>
      <p className="text-sm text-ink-2">
        {formatPkr(order.totalAmount)} · Commission {formatPkr(order.platformCommission)} · Restaurant {formatPkr(order.restaurantEarnings)}
      </p>
      <OrderTimeline order={order} />
      <div className="rounded-2xl bg-surface p-5">
        <p className="font-medium">Assign rider</p>
        <div className="mt-3 flex gap-2">
          <select className="h-11 flex-1 rounded-xl border px-3 text-sm" value={riderUserId} onChange={(e) => setRiderUserId(e.target.value)}>
            <option value="">Select rider</option>
            {(riders.data?.data || []).map((r) => {
              const u = typeof r.userId === "object" ? (r.userId as User) : null;
              const uid = u?._id || idOf(r.userId);
              return (
                <option key={r._id} value={uid}>
                  {u?.fullName || uid}
                </option>
              );
            })}
          </select>
          <Button disabled={!riderUserId} onClick={() => assign.mutate()}>
            Assign
          </Button>
        </div>
      </div>
    </div>
  );
}
