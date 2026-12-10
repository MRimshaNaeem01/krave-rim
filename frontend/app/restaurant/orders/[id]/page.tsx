"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import { OrderTimeline } from "@/components/order-timeline";
import { Button } from "@/components/ui/button";
import { formatPkr } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Order, OrderStatus } from "@/types/api";

const nextFor: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING: "CONFIRMED",
  CONFIRMED: "PREPARING",
  PREPARING: "READY_FOR_PICKUP",
};

export default function RestOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["order", id], queryFn: () => getData<Order>(`/orders/${id}`) });
  const order = q.data?.data;
  const update = useMutation({
    mutationFn: (status: OrderStatus) => api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => {
      toast.success("Updated");
      qc.invalidateQueries({ queryKey: ["order", id] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  if (!order) return null;
  const next = nextFor[order.orderStatus];
  return (
    <div className="grid gap-4">
      <h1 className="font-display text-[26px] font-semibold">{order.orderNumber}</h1>
      <p className="text-sm text-ink-2">Total {formatPkr(order.totalAmount)} · COD</p>
      <OrderTimeline order={order} />
      <div className="flex flex-wrap gap-2">
        {order.orderStatus === "PENDING" && (
          <Button variant="danger" onClick={() => update.mutate("REJECTED")}>
            Reject
          </Button>
        )}
        {next && <Button onClick={() => update.mutate(next)}>Mark {next.replaceAll("_", " ")}</Button>}
      </div>
    </div>
  );
}
