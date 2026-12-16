"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Star } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/skeleton";
import { getData } from "@/services/api";
import type { Review } from "@/types/api";

export default function ReviewsPage() {
  const q = useQuery({ queryKey: ["my-reviews"], queryFn: () => getData<Review[]>("/reviews/mine") });
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-coral">Account</p>
      <h1 className="font-display text-[28px] font-semibold">My reviews</h1>
      <p className="mt-1 text-sm text-ink-2">Reviews you’ve left for restaurants after completed orders.</p>

      {q.isError && <div className="mt-4"><ErrorState message="Could not load your reviews." onRetry={() => q.refetch()} /></div>}
      <div className="mt-5 grid gap-3">
        {q.isLoading && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        {(q.data?.data || []).map((r) => (
          <Card key={r._id}>
            <CardBody>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2" aria-label={`${r.rating} out of 5`}>
                    <div className="flex text-warn">
                      {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-warn" : "text-line"}`} />)}
                    </div>
                    <span className="text-sm font-medium text-ink">{r.rating}/5</span>
                  </div>
                  <p className="mt-2 text-sm text-ink-2">{r.comment || "No written comment."}</p>
                </div>
                <span className="shrink-0 text-xs text-ink-3">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}</span>
              </div>
            </CardBody>
          </Card>
        ))}
        {!q.isLoading && !q.data?.data?.length && (
          <EmptyState title="No reviews yet" description="After a delivered order, you can rate the restaurant from the order details page." action={<Link href="/account/orders" className="inline-flex"><span className="text-sm font-semibold text-brand">Go to orders</span></Link>} />
        )}
      </div>
    </div>
  );
}
