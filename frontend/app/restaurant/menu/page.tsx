"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { MenuDescriptionButton } from "@/components/ai/menu-description-dialog";
import { formatPkr } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Category, MenuItem } from "@/types/api";

export default function MenuAdmin() {
  const qc = useQueryClient();
  const cats = useQuery({ queryKey: ["cats-mine"], queryFn: () => getData<Category[]>("/categories/mine") });
  const items = useQuery({ queryKey: ["menu-mine"], queryFn: () => getData<MenuItem[]>("/menu/mine") });
  const [catName, setCatName] = useState("");
  const [item, setItem] = useState({ categoryId: "", name: "", description: "", price: 0 });

  const addCat = useMutation({
    mutationFn: () => api.post("/categories", { name: catName }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cats-mine"] });
      setCatName("");
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const addItem = useMutation({
    mutationFn: () => api.post("/menu", { ...item, price: Number(item.price) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["menu-mine"] });
      toast.success("Item added");
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h1 className="font-display text-[26px] font-semibold">Menu</h1>
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addCat.mutate();
          }}
        >
          <Input placeholder="New category" value={catName} onChange={(e) => setCatName(e.target.value)} />
          <Button type="submit">Add</Button>
        </form>
        <div className="mt-4 grid gap-2">
          {(cats.data?.data || []).map((c) => (
            <Card key={c._id}>
              <CardBody className="flex items-center justify-between">
                <span>{c.name}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await api.delete(`/categories/${c._id}`);
                    qc.invalidateQueries({ queryKey: ["cats-mine"] });
                  }}
                >
                  Deactivate
                </Button>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
      <div>
        <h2 className="font-semibold">Items</h2>
        <form
          className="mt-3 grid gap-2 rounded-2xl bg-surface p-4"
          onSubmit={(e) => {
            e.preventDefault();
            addItem.mutate();
          }}
        >
          <Label>Category</Label>
          <select className="h-11 rounded-xl border border-line px-3" value={item.categoryId} onChange={(e) => setItem({ ...item, categoryId: e.target.value })}>
            <option value="">Select</option>
            {(cats.data?.data || []).map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <Input placeholder="Name" value={item.name} onChange={(e) => setItem({ ...item, name: e.target.value })} />
          <Input placeholder="Description" value={item.description} onChange={(e) => setItem({ ...item, description: e.target.value })} />
          <Input type="number" placeholder="Price" value={item.price} onChange={(e) => setItem({ ...item, price: Number(e.target.value) })} />
          <Button type="submit">Add item</Button>
        </form>
        <div className="mt-4 grid gap-2">
          {(items.data?.data || []).map((m) => (
            <Card key={m._id}>
              <CardBody className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p>{m.name}</p>
                  <p className="text-sm text-ink-2">{formatPkr(m.price)}</p>
                  <p className="mt-0.5 line-clamp-2 text-[12px] text-ink-3">
                    {m.description || "No description yet"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <MenuDescriptionButton item={m} onSaved={() => qc.invalidateQueries({ queryKey: ["menu-mine"] })} />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await api.patch(`/menu/${m._id}`, { isAvailable: !m.isAvailable });
                      qc.invalidateQueries({ queryKey: ["menu-mine"] });
                    }}
                  >
                    {m.isAvailable ? "Available" : "Unavailable"}
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
