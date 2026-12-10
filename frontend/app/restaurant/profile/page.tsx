"use client";

import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Restaurant } from "@/types/api";
import { useEffect } from "react";

export default function RestProfile() {
  const q = useQuery({
    queryKey: ["my-restaurant"],
    queryFn: () => getData<Restaurant>("/restaurants/me/profile"),
    retry: false,
  });
  const form = useForm({
    defaultValues: { name: "", description: "", address: "", phone: "", cuisineTypes: "", minimumOrderAmount: 300, estimatedPreparationTime: 25, isOpen: true, isTemporarilyPaused: false },
  });
  useEffect(() => {
    const r = q.data?.data;
    if (!r) return;
    form.reset({
      name: r.name,
      description: r.description,
      address: r.address,
      phone: r.phone,
      cuisineTypes: r.cuisineTypes?.join(", "),
      minimumOrderAmount: r.minimumOrderAmount,
      estimatedPreparationTime: r.estimatedPreparationTime,
      isOpen: r.isOpen,
      isTemporarilyPaused: r.isTemporarilyPaused,
    });
  }, [q.data, form]);

  async function onSubmit(v: {
    name: string;
    description: string;
    address: string;
    phone: string;
    cuisineTypes: string;
    minimumOrderAmount: number;
    estimatedPreparationTime: number;
    isOpen: boolean;
    isTemporarilyPaused: boolean;
  }) {
    try {
      const payload = {
        ...v,
        cuisineTypes: v.cuisineTypes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        minimumOrderAmount: Number(v.minimumOrderAmount),
        estimatedPreparationTime: Number(v.estimatedPreparationTime),
        isOpen: Boolean(v.isOpen),
        isTemporarilyPaused: Boolean(v.isTemporarilyPaused),
      };
      if (q.data?.data) await api.patch("/restaurants/me/profile", payload);
      else await api.post("/restaurants", payload);
      toast.success("Saved");
      q.refetch();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  }

  return (
    <form className="grid max-w-xl gap-3" onSubmit={form.handleSubmit(onSubmit)}>
      <h1 className="font-display text-[26px] font-semibold">Restaurant profile</h1>
      {q.data?.data && <Badge>{q.data.data.approvalStatus}</Badge>}
      <div>
        <Label>Name</Label>
        <Input {...form.register("name")} />
      </div>
      <div>
        <Label>Description</Label>
        <Textarea {...form.register("description")} />
      </div>
      <div>
        <Label>Address</Label>
        <Input {...form.register("address")} />
      </div>
      <div>
        <Label>Phone</Label>
        <Input {...form.register("phone")} />
      </div>
      <div>
        <Label>Cuisines (comma separated)</Label>
        <Input {...form.register("cuisineTypes")} />
      </div>
      <div>
        <Label>Minimum order</Label>
        <Input type="number" {...form.register("minimumOrderAmount")} />
      </div>
      <div>
        <Label>Prep time (min)</Label>
        <Input type="number" {...form.register("estimatedPreparationTime")} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...form.register("isOpen")} /> Open
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...form.register("isTemporarilyPaused")} /> Pause orders
      </label>
      <Button type="submit">{q.data?.data ? "Update" : "Create profile"}</Button>
    </form>
  );
}
