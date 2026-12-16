"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, Star } from "lucide-react";
import { OrderTimeline } from "@/components/order-timeline";
import { OrderChatButton } from "@/components/order-chat";
import { SmartReorderButton } from "@/components/ai/smart-reorder-button";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { Skeleton, ErrorState } from "@/components/ui/skeleton";
import { formatPkr } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Order } from "@/types/api";

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const orderQ = useQuery({ queryKey: ["order", id], queryFn: () => getData<Order>(`/orders/${id}`) });
  const order = orderQ.data?.data;

  const cancel = useMutation({
    mutationFn: () => api.patch(`/orders/${id}/status`, { status: "CANCELLED", note: "Cancelled by customer" }),
    onSuccess: () => { toast.success("Order cancelled."); qc.invalidateQueries({ queryKey: ["order", id] }); qc.invalidateQueries({ queryKey: ["my-orders-all"] }); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (orderQ.isLoading) return <div className="space-y-4"><Skeleton className="h-10 w-56" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div>;
  if (orderQ.isError || !order) return <ErrorState message="Could not load this order." onRetry={() => orderQ.refetch()} />;

  const rider = order.riderId && typeof order.riderId === "object" ? order.riderId : null;

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    setSubmittingReview(true);
    try {
      await api.post("/reviews", { orderId: order._id, rating, comment: comment.trim() || undefined });
      toast.success("Review submitted. Thank you!");
      setComment("");
      qc.invalidateQueries({ queryKey: ["reviews", (order.restaurantId as any)?._id || order.restaurantId] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="grid gap-5">
      <div>
        <Link href="/account/orders" className="inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-plum"><ArrowLeft className="h-4 w-4" /> Back to orders</Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[28px] font-semibold">{order.orderNumber}</h1>
              <StatusBadge status={order.orderStatus} />
            </div>
            <p className="mt-1 text-sm text-ink-2">{order.restaurantSnapshot?.name} · Cash on delivery · Placed {new Date(order.createdAt).toLocaleString()}</p>
          </div>
          <SmartReorderButton orderId={order._id} label="Reorder" size="md" />
        </div>
      </div>

      <Card>
        <CardBody>
          <h2 className="font-display text-lg font-semibold">Order status</h2>
          <div className="mt-4"><OrderTimeline order={order} /></div>
        </CardBody>
      </Card>

      {rider && (
        <Card>
          <CardBody className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-3">Your rider</p>
              <p className="mt-1 font-semibold text-ink">{rider.fullName}</p>
              {rider.phone && <a href={`tel:${rider.phone}`} className="text-sm text-brand hover:underline">{rider.phone}</a>}
            </div>
            <OrderChatButton orderId={order._id} title={rider.fullName} label="Chat with rider" />
          </CardBody>
        </Card>
      )}

      <Card>
        <CardBody>
          <h2 className="font-display text-lg font-semibold">Items</h2>
          <div className="mt-3 divide-y divide-line">
            {order.items.map((i) => (
              <div key={i.menuItemId + i.name} className="flex justify-between gap-4 py-2.5 text-sm">
                <span className="text-ink-2"><span className="font-medium text-ink">{i.quantity} ×</span> {i.name}</span>
                <span className="tabular text-ink">{formatPkr(i.lineTotal)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
            <div className="flex justify-between"><span className="text-ink-2">Subtotal</span><span className="tabular">{formatPkr(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink-2">Delivery fee</span><span className="tabular">{formatPkr(order.deliveryFee)}</span></div>
            {order.discount > 0 && <div className="flex justify-between text-ok"><span>Discount</span><span className="tabular">-{formatPkr(order.discount)}</span></div>}
            <div className="flex justify-between border-t border-line pt-2 font-semibold text-[15px]"><span>Total</span><span className="tabular">{formatPkr(order.totalAmount)}</span></div>
          </div>
        </CardBody>
      </Card>

      {order.customerNotes && (
        <Card><CardBody><h2 className="font-semibold">Delivery note</h2><p className="mt-1 text-sm text-ink-2">{order.customerNotes}</p></CardBody></Card>
      )}

      {order.orderStatus === "PENDING" && (
        <Card>
          <CardBody className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium text-ink">Need to cancel?</p>
              <p className="text-sm text-ink-2">You can cancel while the order is still pending.</p>
            </div>
            <Button variant="danger" loading={cancel.isPending} onClick={() => { if (confirm("Cancel this order?")) cancel.mutate(); }}>Cancel order</Button>
          </CardBody>
        </Card>
      )}

      {order.orderStatus === "DELIVERED" && (
        <Card>
          <CardBody>
            <h2 className="font-display text-lg font-semibold">Rate this order</h2>
            <p className="mt-1 text-sm text-ink-2">Your review helps other customers and the restaurant.</p>
            <form className="mt-4 grid gap-4 max-w-xl" onSubmit={submitReview}>
              <div>
                <p className="mb-2 text-[13px] font-medium text-ink">Rating</p>
                <div className="flex items-center gap-1">
                  {[1,2,3,4,5].map((n) => (
                    <button key={n} type="button" onClick={() => setRating(n)} className="rounded-md p-1" aria-label={`Rate ${n} out of 5`}>
                      <Star className={`h-7 w-7 transition ${n <= rating ? "fill-warn text-warn" : "text-line hover:text-warn/60"}`} />
                    </button>
                  ))}
                  <span className="ml-2 text-sm text-ink-2">{rating}/5</span>
                </div>
              </div>
              <Field label="Comment (optional)" htmlFor="comment">
                <Textarea id="comment" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What was good? What could be better?" />
              </Field>
              <div>
                <Button type="submit" variant="coral" loading={submittingReview}>Submit review</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
