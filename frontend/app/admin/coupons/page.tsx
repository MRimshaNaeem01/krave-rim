"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Coupon } from "@/types/api";

export default function AdminCoupons() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["coupons"], queryFn: () => getData<Coupon[]>("/admin/coupons") });
  const [form, setForm] = useState({
    code: "",
    discountType: "FLAT" as "FLAT" | "PERCENTAGE",
    discountValue: 100,
    minimumOrderAmount: 500,
    startDate: new Date().toISOString().slice(0, 10),
    expiryDate: new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10),
  });
  const create = useMutation({
    mutationFn: () =>
      api.post("/admin/coupons", {
        ...form,
        discountValue: Number(form.discountValue),
        minimumOrderAmount: Number(form.minimumOrderAmount),
        startDate: new Date(form.startDate).toISOString(),
        expiryDate: new Date(form.expiryDate).toISOString(),
      }),
    onSuccess: () => {
      toast.success("Coupon created");
      qc.invalidateQueries({ queryKey: ["coupons"] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h1 className="font-display text-[26px] font-semibold">Coupons</h1>
        <div className="mt-4 grid gap-3">
          {(q.data?.data || []).map((c) => (
            <Card key={c._id}>
              <CardBody className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{c.code}</p>
                  <p className="text-sm text-ink-2">
                    {c.discountType} {c.discountValue} · {c.isActive ? "Active" : "Off"}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await api.delete(`/admin/coupons/${c._id}`);
                    qc.invalidateQueries({ queryKey: ["coupons"] });
                  }}
                >
                  Delete
                </Button>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
      <form
        className="grid gap-3 rounded-2xl bg-surface p-5"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        <h2 className="font-semibold">Create coupon</h2>
        <Label>Code</Label>
        <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        <Label>Type</Label>
        <select
          className="h-11 rounded-xl border px-3"
          value={form.discountType}
          onChange={(e) => setForm({ ...form, discountType: e.target.value as "FLAT" | "PERCENTAGE" })}
        >
          <option value="FLAT">FLAT</option>
          <option value="PERCENTAGE">PERCENTAGE</option>
        </select>
        <Label>Value</Label>
        <Input type="number" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} />
        <Button type="submit">Create</Button>
      </form>
    </div>
  );
}
