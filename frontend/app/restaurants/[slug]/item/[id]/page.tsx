"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, Clock, Minus, Plus } from "lucide-react";
import { CustomerShell } from "@/components/layout/customer-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton, ErrorState } from "@/components/ui/skeleton";
import { FOOD_FALLBACK } from "@/constants/brand";
import { formatPkr } from "@/lib/utils";
import { getData } from "@/services/api";
import { useCartStore } from "@/store/cart-store";
import type { MenuItem, Restaurant } from "@/types/api";

export default function MenuItemPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const itemQ = useQuery({ queryKey: ["menu-item", id], queryFn: () => getData<MenuItem>(`/menu/${id}`) });
  const restQ = useQuery({ queryKey: ["restaurant", slug], queryFn: () => getData<Restaurant>(`/restaurants/${slug}`) });
  const addItem = useCartStore((s) => s.addItem);
  const replaceAndAdd = useCartStore((s) => s.replaceAndAdd);
  const cartName = useCartStore((s) => s.restaurantName);
  const item = itemQ.data?.data;
  const restaurant = restQ.data?.data;

  function doAdd(replace = false) {
    if (!restaurant || !item) return;
    const payload = { id: restaurant._id, name: restaurant.name, slug: restaurant.slug, minimumOrderAmount: restaurant.minimumOrderAmount };
    const line = { menuItemId: item._id, name: item.name, price: item.price, image: item.image };
    const r = replace ? (replaceAndAdd(payload, line, qty), "ok" as const) : addItem(payload, line, qty);
    if (r === "replace-needed") { setReplaceOpen(true); return; }
    toast.success(`${item.name} added to cart`);
    router.push("/cart");
  }

  if (itemQ.isLoading || restQ.isLoading) {
    return <CustomerShell><main className="container-kr max-w-4xl py-8"><Skeleton className="aspect-[4/3] rounded-[24px]" /></main></CustomerShell>;
  }
  if (itemQ.isError || !item) {
    return <CustomerShell><main className="container-kr max-w-4xl py-8"><ErrorState message="This item could not be loaded." onRetry={() => itemQ.refetch()} /></main></CustomerShell>;
  }

  const closed = !restaurant?.isOpen || restaurant?.isTemporarilyPaused;
  const unavailable = closed || !item.isAvailable;

  return (
    <CustomerShell>
      <main className="container-kr max-w-5xl py-6 pb-16">
        <Link href={`/restaurants/${slug}`} className="inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-plum">
          <ArrowLeft className="h-4 w-4" /> Back to {restaurant?.name || "restaurant"}
        </Link>
        <div className="mt-4 grid gap-8 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-peach ring-1 ring-line">
            <Image src={item.image || FOOD_FALLBACK} alt={item.name} fill className="object-cover" priority sizes="(max-width:1024px) 100vw, 50vw" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {item.isFeatured && <Badge tone="coral">Popular</Badge>}
              <Badge tone={unavailable ? "closed" : "open"}>{closed ? "Restaurant closed" : item.isAvailable ? "Available" : "Unavailable"}</Badge>
            </div>
            <h1 className="mt-3 font-display text-[32px] font-semibold leading-tight text-ink">{item.name}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{item.description || "Prepared fresh by the kitchen."}</p>
            <p className="mt-5 font-display text-2xl font-semibold tabular text-plum">{formatPkr(item.price)}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-2"><Clock className="h-4 w-4" /> Prep time: {item.preparationTime || restaurant?.estimatedPreparationTime || 20} min</p>

            <div className="mt-8 rounded-[20px] border border-line bg-surface p-4">
              <p className="text-sm font-medium text-ink">Quantity</p>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <div className="inline-flex items-center rounded-full border border-line bg-canvas">
                  <button type="button" className="grid h-10 w-10 place-items-center rounded-full text-ink-2 hover:bg-lilac-soft" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
                  <span className="w-10 text-center text-sm font-semibold tabular">{qty}</span>
                  <button type="button" className="grid h-10 w-10 place-items-center rounded-full text-ink-2 hover:bg-lilac-soft" onClick={() => setQty((q) => q + 1)} aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
                </div>
                <p className="text-sm text-ink-2">Item total: <span className="font-semibold tabular text-ink">{formatPkr(item.price * qty)}</span></p>
              </div>
              <Button className="mt-4 w-full" variant="coral" size="lg" disabled={unavailable || !restaurant} onClick={() => doAdd(false)}>
                {closed ? "Restaurant is closed" : !item.isAvailable ? "Item unavailable" : `Add ${qty} to cart`}
              </Button>
              {unavailable && <p className="mt-2 text-center text-[12px] text-ink-3">You can browse other items from this restaurant.</p>}
            </div>
          </div>
        </div>
      </main>

      <Dialog open={replaceOpen} onClose={() => setReplaceOpen(false)} title="Replace cart items?" description="Your cart has items from another restaurant. You can only order from one restaurant at a time.">
        <div className="rounded-[12px] bg-canvas p-3 text-sm text-ink-2">Current cart: <span className="font-medium text-ink">{cartName || "Another restaurant"}</span></div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setReplaceOpen(false)}>Keep current cart</Button>
          <Button variant="coral" onClick={() => { setReplaceOpen(false); doAdd(true); }}>Replace and add</Button>
        </div>
      </Dialog>
    </CustomerShell>
  );
}
