"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Restaurant } from "@/types/api";
import toast from "react-hot-toast";
import { useState } from "react";

export default function AdminRestaurants() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const q = useQuery({
    queryKey: ["admin-rest", search],
    queryFn: () => getData<Restaurant[]>("/admin/restaurants", { search: search || undefined, limit: 50 }),
  });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: object }) => api.patch(`/admin/restaurants/${id}`, body),
    onSuccess: () => {
      toast.success("Updated");
      qc.invalidateQueries({ queryKey: ["admin-rest"] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  return (
    <div>
      <h1 className="font-display text-[26px] font-semibold">Restaurants</h1>
      <Input className="mt-4 max-w-sm" placeholder="Search name" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="mt-4 grid gap-3">
        {(q.data?.data || []).map((r) => (
          <Card key={r._id}>
            <CardBody>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-sm text-ink-2">{r.cuisineTypes?.join(", ")}</p>
                </div>
                <StatusBadge status={r.approvalStatus} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => update.mutate({ id: r._id, body: { approvalStatus: "APPROVED" } })}>
                  Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => update.mutate({ id: r._id, body: { approvalStatus: "REJECTED" } })}>
                  Reject
                </Button>
                <Button size="sm" variant="danger" onClick={() => update.mutate({ id: r._id, body: { approvalStatus: "SUSPENDED" } })}>
                  Suspend
                </Button>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
