"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardBody } from "@/components/ui/card";
import { getData } from "@/services/api";
import type { Review } from "@/types/api";

export default function ReviewsPage() {
  const q = useQuery({ queryKey: ["my-reviews"], queryFn: () => getData<Review[]>("/reviews/mine") });
  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">My reviews</h1>
      <div className="mt-4 grid gap-3">
        {(q.data?.data || []).map((r) => (
          <Card key={r._id}>
            <CardBody>
              <p className="font-medium">{r.rating}/5</p>
              <p className="text-sm text-ink-2">{r.comment}</p>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
