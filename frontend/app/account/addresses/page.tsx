"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";
import { CITY } from "@/constants/brand";
import { safeNext } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Address } from "@/types/api";

const empty = {
  label: "Home",
  recipientName: "",
  phone: "",
  addressLine: "",
  area: "",
  city: CITY,
  deliveryInstructions: "",
  isDefault: true,
};

export default function AddressesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-ink-2">Loading…</div>}>
      <AddressesInner />
    </Suspense>
  );
}

function AddressesInner() {
  const qc = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"), "");
  const [form, setForm] = useState(empty);
  const list = useQuery({ queryKey: ["addresses"], queryFn: () => getData<Address[]>("/addresses") });
  const create = useMutation({
    mutationFn: () => api.post("/addresses", form),
    onSuccess: () => {
      toast.success("Address saved");
      qc.invalidateQueries({ queryKey: ["addresses"] });
      setForm(empty);
      if (next) router.push(next);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        {next && (
          <Link href={next} className="mb-3 inline-block text-sm font-semibold text-brand">
            ← Back to checkout
          </Link>
        )}
        <h1 className="font-display text-[26px] font-semibold">My addresses</h1>
        <div className="mt-4 grid gap-3">
          {(list.data?.data || []).map((a) => (
            <Card key={a._id}>
              <CardBody>
                <p className="font-medium">
                  {a.label} {a.isDefault ? "· Default" : ""}
                </p>
                <p className="text-sm text-ink-2">
                  {a.recipientName}, {a.addressLine}, {a.area}, {a.city || CITY}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2"
                  onClick={async () => {
                    try {
                      await api.delete(`/addresses/${a._id}`);
                      qc.invalidateQueries({ queryKey: ["addresses"] });
                    } catch (e) {
                      toast.error(getErrorMessage(e));
                    }
                  }}
                >
                  Delete
                </Button>
              </CardBody>
            </Card>
          ))}
          {!list.data?.data?.length && <EmptyState title="No addresses" description="Add one to checkout." />}
        </div>
      </div>
      <form
        className="grid gap-3 self-start rounded-2xl bg-surface p-5"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        <h2 className="font-semibold">Add address</h2>
        {(["label", "recipientName", "phone", "addressLine", "area"] as const).map((k) => (
          <div key={k}>
            <Label className="capitalize">{k.replace(/([A-Z])/g, " $1")}</Label>
            <Input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} required={k !== "label"} />
          </div>
        ))}
        <div>
          <Label>City</Label>
          <Select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
            <option value={CITY}>{CITY}</option>
          </Select>
        </div>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending ? "Saving…" : "Save address"}
        </Button>
      </form>
    </div>
  );
}
