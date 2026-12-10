"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { api, getData, getErrorMessage } from "@/services/api";
import type { DeliveryZone } from "@/types/api";

type Settings = {
  platformName: string;
  deliveryFee: number;
  defaultCommissionPercentage: number;
  minimumOrderAmount: number;
  freeDeliveryThreshold: number;
  supportPhone: string;
  supportEmail: string;
  maintenanceMode: boolean;
  riderEarningPerDelivery: number;
};

export default function AdminSettings() {
  const q = useQuery({ queryKey: ["admin-settings"], queryFn: () => getData<Settings>("/admin/settings") });
  const zones = useQuery({ queryKey: ["zones"], queryFn: () => getData<DeliveryZone[]>("/settings/delivery-zones") });
  const form = useForm<Settings>();
  useEffect(() => {
    if (q.data?.data) form.reset(q.data.data);
  }, [q.data, form]);

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form
        className="grid gap-3"
        onSubmit={form.handleSubmit(async (v) => {
          try {
            await api.patch("/admin/settings", {
              ...v,
              deliveryFee: Number(v.deliveryFee),
              defaultCommissionPercentage: Number(v.defaultCommissionPercentage),
              minimumOrderAmount: Number(v.minimumOrderAmount),
              freeDeliveryThreshold: Number(v.freeDeliveryThreshold),
              riderEarningPerDelivery: Number(v.riderEarningPerDelivery),
            });
            toast.success("Settings saved");
          } catch (e) {
            toast.error(getErrorMessage(e));
          }
        })}
      >
        <h1 className="font-display text-[26px] font-semibold">Platform settings</h1>
        {(["platformName", "supportPhone", "supportEmail"] as const).map((k) => (
          <div key={k}>
            <Label>{k}</Label>
            <Input {...form.register(k)} />
          </div>
        ))}
        {(["deliveryFee", "defaultCommissionPercentage", "minimumOrderAmount", "freeDeliveryThreshold", "riderEarningPerDelivery"] as const).map(
          (k) => (
            <div key={k}>
              <Label>{k}</Label>
              <Input type="number" {...form.register(k)} />
            </div>
          ),
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...form.register("maintenanceMode")} /> Maintenance mode
        </label>
        <Button type="submit">Save</Button>
      </form>
      <div>
        <h2 className="font-semibold">Delivery zones</h2>
        <div className="mt-3 grid gap-3">
          {(zones.data?.data || []).map((z) => (
            <Card key={z._id}>
              <CardBody>
                <p className="font-medium">{z.name}</p>
                <p className="text-sm text-ink-2">
                  {z.city} · PKR {z.deliveryFee} · {z.areas?.join(", ")}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
