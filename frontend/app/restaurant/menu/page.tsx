"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { MenuDescriptionButton } from "@/components/ai/menu-description-dialog";
import { formatPkr } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import type { Category, MenuItem } from "@/types/api";

export default function MenuAdmin() {
  const qc = useQueryClient();
  const cats = useQuery({ queryKey: ["cats-mine"], queryFn: () => getData<Category[]>("/categories/mine") });
  const items = useQuery({ queryKey: ["menu-mine"], queryFn: () => getData<MenuItem[]>("/menu/mine") });
  const [catName, setCatName] = useState("");
  const [item, setItem] = useState({ categoryId: "", name: "", description: "", price: "" });

  const addCat = useMutation({
    mutationFn: () => api.post("/categories", { name: catName.trim() }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["cats-mine"] }); setCatName(""); toast.success("Category added."); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const addItem = useMutation({
    mutationFn: () => api.post("/menu", { ...item, price: Number(item.price) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["menu-mine"] }); setItem({ categoryId: item.categoryId, name: "", description: "", price: "" }); toast.success("Menu item added."); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-coral">Restaurant</p>
      <h1 className="font-display text-[28px] font-semibold">Menu & categories</h1>
      <p className="mt-1 text-sm text-ink-2">Manage categories and menu items. Changes are saved to your live menu.</p>
      {(cats.isError || items.isError) && (
        <div className="mt-4 rounded-[14px] border border-[#F3D6A8] bg-[#FFF8EC] px-4 py-3 text-sm text-[#8A5A00]">
          <p className="font-medium">Restaurant profile setup needed</p>
          <p className="mt-1">If this is a new restaurant account, complete your restaurant profile first, then come back to add categories and items.</p>
          <a href="/restaurant/profile" className="mt-2 inline-block font-semibold text-plum underline-offset-2 hover:underline">Go to restaurant profile</a>
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[340px_1fr]">
        <div className="space-y-5">
          <Card>
            <CardBody>
              <h2 className="font-display text-lg font-semibold">Categories</h2>
              <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (catName.trim()) addCat.mutate(); }}>
                <Input placeholder="e.g. Burgers" value={catName} onChange={(e) => setCatName(e.target.value)} aria-label="New category name" />
                <Button type="submit" loading={addCat.isPending} disabled={!catName.trim()}><Plus className="h-4 w-4" /> Add</Button>
              </form>
              <div className="mt-4 grid gap-2">
                {(cats.data?.data || []).map((c) => (
                  <div key={c._id} className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-canvas/50 px-3 py-2.5">
                    <span className="text-sm font-medium text-ink">{c.name}</span>
                    <button className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-medium text-ink-3 hover:bg-[#FDECEC] hover:text-danger" onClick={async () => { try { await api.delete(`/categories/${c._id}`); qc.invalidateQueries({ queryKey: ["cats-mine"] }); toast.success("Category deactivated."); } catch (e) { toast.error(getErrorMessage(e)); } }}>
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                ))}
                {!cats.data?.data?.length && <p className="text-sm text-ink-2">No categories yet. Add one before creating menu items.</p>}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <h2 className="font-display text-lg font-semibold">Add menu item</h2>
              <form className="mt-4 grid gap-4" onSubmit={(e) => { e.preventDefault(); addItem.mutate(); }}>
                <Field label="Category" htmlFor="categoryId" required>
                  <Select id="categoryId" value={item.categoryId} onChange={(e) => setItem({ ...item, categoryId: e.target.value })} required>
                    <option value="">Select a category</option>
                    {(cats.data?.data || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </Select>
                </Field>
                <Field label="Item name" htmlFor="name" required>
                  <Input id="name" placeholder="e.g. Chicken Burger" value={item.name} onChange={(e) => setItem({ ...item, name: e.target.value })} required />
                </Field>
                <Field label="Description" htmlFor="description" hint="Short and clear. You can also use AI to generate it after saving.">
                  <Textarea id="description" placeholder="What's in it, what makes it good" value={item.description} onChange={(e) => setItem({ ...item, description: e.target.value })} />
                </Field>
                <Field label="Price (PKR)" htmlFor="price" required>
                  <Input id="price" type="number" min={0} step="1" placeholder="0" value={item.price} onChange={(e) => setItem({ ...item, price: e.target.value })} required />
                </Field>
                <Button type="submit" variant="coral" loading={addItem.isPending} disabled={!item.categoryId || !item.name.trim() || item.price === ""}>Add item</Button>
              </form>
            </CardBody>
          </Card>
        </div>

        <div>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">Your menu items</h2>
            <span className="text-sm text-ink-3">{(items.data?.data || []).length} items</span>
          </div>
          <div className="mt-4 grid gap-3">
            {(items.data?.data || []).map((m) => (
              <Card key={m._id}>
                <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-ink">{m.name}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${m.isAvailable ? "bg-[#E8F6EF] text-ok" : "bg-[#FDECEC] text-danger"}`}>{m.isAvailable ? "Available" : "Unavailable"}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold tabular text-plum">{formatPkr(m.price)}</p>
                    <p className="mt-1 text-[13px] text-ink-2">{m.description || "No description yet. You can generate one with AI."}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <MenuDescriptionButton item={m} onSaved={() => qc.invalidateQueries({ queryKey: ["menu-mine"] })} />
                    <Button size="sm" variant="outline" onClick={async () => { try { await api.patch(`/menu/${m._id}`, { isAvailable: !m.isAvailable }); qc.invalidateQueries({ queryKey: ["menu-mine"] }); } catch (e) { toast.error(getErrorMessage(e)); } }}>
                      {m.isAvailable ? "Mark unavailable" : "Mark available"}
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ))}
            {!items.isLoading && !items.data?.data?.length && <div className="rounded-[18px] border border-dashed border-line bg-canvas/50 p-8 text-center text-sm text-ink-2">No menu items yet. Add a category, then create your first item.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
