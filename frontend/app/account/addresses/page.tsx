"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/skeleton";
import { CITY } from "@/constants/brand";
import { safeNext } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Address } from "@/types/api";

const empty = { label: "Home", recipientName: "", phone: "", addressLine: "", area: "", city: CITY, deliveryInstructions: "", isDefault: true };

export default function AddressesPage() {
  return <Suspense fallback={<div className="p-4 text-sm text-ink-2">Loading…</div>}><AddressesInner /></Suspense>;
}

function AddressesInner() {
  const qc = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"), "");
  const [form, setForm] = useState(empty);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const list = useQuery({ queryKey: ["addresses"], queryFn: () => getData<Address[]>("/addresses") });
  const create = useMutation({
    mutationFn: () => api.post("/addresses", form),
    onSuccess: () => {
      toast.success("Address saved.");
      qc.invalidateQueries({ queryKey: ["addresses"] });
      setForm(empty);
      if (next) router.push(next);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/addresses/${id}`),
    onSuccess: () => { toast.success("Address deleted."); qc.invalidateQueries({ queryKey: ["addresses"] }); setDeleteId(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
      <div>
        {next && <Link href={next} className="mb-3 inline-flex text-sm font-semibold text-brand hover:text-plum">← Back to checkout</Link>}
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-coral">Account</p>
        <h1 className="font-display text-[28px] font-semibold">Saved addresses</h1>
        <p className="mt-1 text-sm text-ink-2">Add the places you usually order to. You can choose one at checkout.</p>

        {list.isError && <div className="mt-4"><ErrorState message="Could not load addresses." onRetry={() => list.refetch()} /></div>}
        <div className="mt-5 grid gap-3">
          {list.isLoading && Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          {(list.data?.data || []).map((a) => (
            <Card key={a._id}>
              <CardBody className="flex items-start justify-between gap-4">
                <div className="flex gap-3">
                  <div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-lilac-soft text-plum"><MapPin className="h-4 w-4" /></div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-ink">{a.label || "Address"}</p>
                      {a.isDefault && <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-semibold text-mint-deep">Default</span>}
                    </div>
                    <p className="mt-1 text-sm text-ink-2">{a.recipientName} · {a.phone}</p>
                    <p className="text-sm text-ink-2">{a.addressLine}{a.area ? `, ${a.area}` : ""}, {a.city || CITY}</p>
                    {a.deliveryInstructions && <p className="mt-1 text-[12px] text-ink-3">Note: {a.deliveryInstructions}</p>}
                  </div>
                </div>
                <button onClick={() => setDeleteId(a._id)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-[#FDECEC] hover:text-danger" aria-label="Delete address">
                  <Trash2 className="h-4 w-4" />
                </button>
              </CardBody>
            </Card>
          ))}
          {!list.isLoading && !list.data?.data?.length && <EmptyState title="No saved addresses" description="Add your first delivery address to make checkout faster." />}
        </div>
      </div>

      <form className="self-start rounded-[20px] border border-line bg-surface p-5 shadow-[var(--shadow)]" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
        <h2 className="font-display text-xl font-semibold">Add a new address</h2>
        <p className="mt-1 text-sm text-ink-2">All fields help the rider find you.</p>
        <div className="mt-5 grid gap-4">
          <Field label="Label" htmlFor="label"><Input id="label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Home, Office, etc." /></Field>
          <Field label="Recipient name" htmlFor="recipientName" required><Input id="recipientName" value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} required placeholder="Who will receive the order" /></Field>
          <Field label="Phone number" htmlFor="phone" required><Input id="phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required placeholder="03xx xxxxxxx" /></Field>
          <Field label="Street address" htmlFor="addressLine" required><Input id="addressLine" value={form.addressLine} onChange={(e) => setForm({ ...form, addressLine: e.target.value })} required placeholder="House / street / building" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Area" htmlFor="area" required><Input id="area" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} required placeholder="Area or neighbourhood" /></Field>
            <Field label="City" htmlFor="city"><Select id="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}><option value={CITY}>{CITY}</option></Select></Field>
          </div>
          <Field label="Delivery instructions (optional)" htmlFor="instructions"><Textarea id="instructions" value={form.deliveryInstructions} onChange={(e) => setForm({ ...form, deliveryInstructions: e.target.value })} placeholder="Gate code, landmark, call on arrival..." /></Field>
          <label className="flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" className="h-4 w-4 accent-[#774d78]" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} /> Set as default address</label>
          <Button type="submit" variant="coral" loading={create.isPending}>{create.isPending ? "Saving..." : "Save address"}</Button>
        </div>
      </form>

      <Dialog open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete this address?" description="This will remove the address from your account. You can add it again later.">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
          <Button variant="danger" loading={del.isPending} onClick={() => deleteId && del.mutate(deleteId)}>Delete address</Button>
        </div>
      </Dialog>
    </div>
  );
}
