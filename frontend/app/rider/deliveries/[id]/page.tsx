"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import { OrderTimeline } from "@/components/order-timeline";
import { OrderChatButton } from "@/components/order-chat";
import { Button } from "@/components/ui/button";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Order, OrderStatus, User } from "@/types/api";

export default function RiderDeliveryDetail() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["order", id], queryFn: () => getData<Order>(`/orders/${id}`) });
  const order = q.data?.data;
  const update = useMutation({
    mutationFn: (status: OrderStatus) => api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => {
      toast.success("Status updated");
      qc.invalidateQueries({ queryKey: ["order", id] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  if (!order) return null;
  const customer = typeof order.customerId === "object" ? (order.customerId as User) : null;
  const rest = typeof order.restaurantId === "object" ? order.restaurantId : null;
  return (
    <div className="grid gap-4">
      <h1 className="font-display text-[26px] font-semibold">{order.orderNumber}</h1>
      <div className="rounded-2xl bg-surface p-5 text-sm">
        <p className="font-medium">Pickup</p>
        <p className="text-ink-2">{order.restaurantSnapshot?.name}</p>
        <p className="text-ink-2">{rest && "address" in rest ? rest.address : order.restaurantSnapshot?.address}</p>
        <p className="mt-3 font-medium">Drop-off</p>
        <p className="text-ink-2">
          {order.deliveryAddressSnapshot?.recipientName} · {order.deliveryAddressSnapshot?.phone}
        </p>
        <p className="text-ink-2">
          {order.deliveryAddressSnapshot?.addressLine}, {order.deliveryAddressSnapshot?.area}
        </p>
        {customer?.phone && <p className="mt-2">Customer phone: {customer.phone}</p>}
      </div>
      {customer?.fullName && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-ink-3">Customer</p>
            <p className="mt-0.5 font-medium">{customer.fullName}</p>
          </div>
          <OrderChatButton orderId={order._id} title={customer.fullName} label="Chat with customer" />
        </div>
      )}
      <OrderTimeline order={order} />
      <div className="grid gap-2">
        {order.orderStatus === "READY_FOR_PICKUP" && (
          <Button size="lg" className="min-h-12 w-full" onClick={() => update.mutate("OUT_FOR_DELIVERY")}>
            Mark picked up / out for delivery
          </Button>
        )}
        {order.orderStatus === "OUT_FOR_DELIVERY" && (
          <Button size="lg" className="min-h-12 w-full" onClick={() => update.mutate("DELIVERED")}>
            Mark delivered
          </Button>
        )}
      </div>
    </div>
  );
}
