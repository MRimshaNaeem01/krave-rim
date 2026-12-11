"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { OrderTimeline } from "@/components/order-timeline";
import { OrderChatButton } from "@/components/order-chat";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { formatPkr, idOf } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import { useCartStore } from "@/store/cart-store";
import type { Order } from "@/types/api";

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const orderQ = useQuery({ queryKey: ["order", id], queryFn: () => getData<Order>(`/orders/${id}`) });
  const replaceAndAdd = useCartStore((s) => s.replaceAndAdd);
  const order = orderQ.data?.data;

  const cancel = useMutation({
    mutationFn: () => api.patch(`/orders/${id}/status`, { status: "CANCELLED", note: "Customer cancellation" }),
    onSuccess: () => {
      toast.success("Cancellation requested");
      qc.invalidateQueries({ queryKey: ["order", id] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (!order) return <p className="text-sm text-ink-2">Loading order…</p>;

  const rider = order.riderId && typeof order.riderId === "object" ? order.riderId : null;

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="font-display text-[26px] font-semibold">{order.orderNumber}</h1>
        <p className="text-sm text-ink-2">{order.restaurantSnapshot?.name} · COD · {formatPkr(order.totalAmount)}</p>
      </div>
      <Card>
        <CardBody>
          <OrderTimeline order={order} />
        </CardBody>
      </Card>
      {rider && (
        <Card>
          <CardBody className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-ink-3">Your rider</p>
              <p className="mt-0.5 font-medium">{rider.fullName}</p>
              {rider.phone && (
                <a href={`tel:${rider.phone}`} className="text-sm text-plum hover:underline">
                  {rider.phone}
                </a>
              )}
            </div>
            <OrderChatButton orderId={order._id} title={rider.fullName} label="Chat with rider" />
          </CardBody>
        </Card>
      )}
      <Card>
        <CardBody>
          {order.items.map((i) => (
            <div key={i.menuItemId + i.name} className="flex justify-between text-sm py-1">
              <span>
                {i.quantity} × {i.name}
              </span>
              <span>{formatPkr(i.lineTotal)}</span>
            </div>
          ))}
          <div className="mt-3 text-sm text-ink-2">
            Subtotal {formatPkr(order.subtotal)} · Discount {formatPkr(order.discount)} · Delivery {formatPkr(order.deliveryFee)}
          </div>
        </CardBody>
      </Card>
      {["PENDING"].includes(order.orderStatus) && (
        <Button variant="danger" onClick={() => cancel.mutate()}>
          Cancel order
        </Button>
      )}
      {order.orderStatus === "DELIVERED" && (
        <form
          className="rounded-2xl bg-surface p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api.post("/reviews", { orderId: order._id, rating, comment });
              toast.success("Review submitted");
            } catch (err) {
              toast.error(getErrorMessage(err));
            }
          }}
        >
          <h2 className="font-semibold">Leave a review</h2>
          <input className="mt-3 w-20" type="number" min={1} max={5} value={rating} onChange={(e) => setRating(Number(e.target.value))} />
          <Textarea className="mt-3" value={comment} onChange={(e) => setComment(e.target.value)} />
          <Button className="mt-3" type="submit">
            Submit review
          </Button>
        </form>
      )}
      <Button
        variant="outline"
        onClick={() => {
          const restId = idOf(order.restaurantId);
          order.items.forEach((item, idx) => {
            const payload = {
              id: restId,
              name: order.restaurantSnapshot.name,
              slug: order.restaurantSnapshot.slug,
              minimumOrderAmount: 0,
            };
            if (idx === 0) replaceAndAdd(payload, { menuItemId: idOf(item.menuItemId), name: item.name, price: item.price, image: item.image }, item.quantity);
            else useCartStore.getState().addItem(payload, { menuItemId: idOf(item.menuItemId), name: item.name, price: item.price, image: item.image }, item.quantity);
          });
          toast.success("Items added to cart");
        }}
      >
        Reorder
      </Button>
    </div>
  );
}
