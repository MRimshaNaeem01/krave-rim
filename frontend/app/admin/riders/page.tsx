"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { api, getData, getErrorMessage } from "@/services/api";
import type { RiderProfile, User } from "@/types/api";
import { idOf } from "@/lib/utils";

export default function AdminRiders() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-riders"], queryFn: () => getData<RiderProfile[]>("/admin/riders") });
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "Rider@123", vehicleType: "Bike", vehicleNumber: "" });
  const create = useMutation({
    mutationFn: () => api.post("/admin/riders", form),
    onSuccess: () => {
      toast.success("Rider created");
      qc.invalidateQueries({ queryKey: ["admin-riders"] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h1 className="font-display text-[26px] font-semibold">Riders</h1>
        <div className="mt-4 grid gap-3">
          {(q.data?.data || []).map((r) => {
            const u = typeof r.userId === "object" ? (r.userId as User) : null;
            return (
              <Card key={r._id}>
                <CardBody className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{u?.fullName || idOf(r.userId)}</p>
                    <p className="text-sm text-ink-2">
                      {r.vehicleType} · {r.isActive ? "Active" : "Inactive"} · {r.isAvailable ? "Available" : "Off"}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await api.patch(`/admin/riders/${r._id}`, { isActive: !r.isActive });
                      qc.invalidateQueries({ queryKey: ["admin-riders"] });
                    }}
                  >
                    Toggle active
                  </Button>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </div>
      <form
        className="grid gap-3 rounded-2xl bg-surface p-5"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        <h2 className="font-semibold">Create rider</h2>
        {(["fullName", "email", "phone", "password", "vehicleType", "vehicleNumber"] as const).map((k) => (
          <div key={k}>
            <Label>{k}</Label>
            <Input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </div>
        ))}
        <Button type="submit">Create</Button>
      </form>
    </div>
  );
}
